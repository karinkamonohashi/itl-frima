"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PHOTO_BUCKET } from "@/lib/photos";
import { getT } from "@/lib/i18n-server";

// 自分の出品を取り消す（削除する）。
// 他人の出品や、リクエスト中・取引中・取引済みの出品は RLS（DB のルール）が拒否するので、1件も消えない。
// そのときは理由を画面に返す（相手の取引とチャットまで消えないように、0029 で決めた）
export async function deleteListing(id: string): Promise<{ error: string } | void> {
  const [supabase, t] = await Promise.all([createClient(), getT()]);
  const { data, error } = await supabase.from("listings").delete().eq("id", id).select("photos");
  if (error || !data?.length) {
    if (error) console.error("deleteListing failed", error);
    return { error: t.detail.deleteBlocked };
  }
  // 消せた出品の写真も、置き場から消す（Storage のルールで自分のファイルしか消せない）
  const photos = (data ?? []).flatMap((r) => (r.photos as string[] | null) ?? []);
  if (photos.length) await supabase.storage.from(PHOTO_BUCKET).remove(photos);
  redirect("/mypage");
}
