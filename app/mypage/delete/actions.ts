"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CHAT_PHOTO_BUCKET, PHOTO_BUCKET } from "@/lib/photos";
import { getT } from "@/lib/i18n-server";

export type DeleteState = { error?: string };

// 退会する。順番：
// ① 取引中がないか確かめる → ② 自分の写真を消す（データベースの外にあるので先に）→ ③ アカウントを消す（0027）
export async function deleteAccount(_prev: DeleteState, form: FormData): Promise<DeleteState> {
  const t = await getT();
  if (form.get("agree") !== "on") return { error: t.deleteAccount.errAgree };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub as string | undefined;
  if (!uid) redirect("/login");

  // ① 取引中のものがあったら、写真を消す前にやめる
  const { count } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .or(`buyer_id.eq.${uid},seller_id.eq.${uid}`)
    .in("status", ["requested", "accepted"]);
  if (count) return { error: t.deleteAccount.errOngoing };

  // ② 出品の写真とアイコン、自分がチャットに送った写真
  const [{ data: mine }, { data: me }, { data: chats }] = await Promise.all([
    supabase.from("listings").select("photos").eq("seller_id", uid),
    supabase.from("profiles").select("avatar").eq("id", uid).maybeSingle(),
    supabase.from("messages").select("photo").eq("sender_id", uid).not("photo", "is", null),
  ]);
  const listingPhotos = (mine ?? []).flatMap((l) => (l.photos as string[] | null) ?? []);
  if (me?.avatar) listingPhotos.push(me.avatar as string); // アイコンも同じ置き場にある
  const chatPhotos = (chats ?? []).map((m) => m.photo as string);
  if (listingPhotos.length) await supabase.storage.from(PHOTO_BUCKET).remove(listingPhotos);
  if (chatPhotos.length) await supabase.storage.from(CHAT_PHOTO_BUCKET).remove(chatPhotos);

  // ③ アカウントを消す（取引中かどうかは DB 側でももう一度確かめる）
  const { data: res, error } = await supabase.rpc("delete_my_account");
  if (error) return { error: t.deleteAccount.errSave };
  if (res === "ongoing") return { error: t.deleteAccount.errOngoing };

  await supabase.auth.signOut();
  redirect("/goodbye");
}
