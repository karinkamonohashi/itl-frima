"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PHOTO_BUCKET } from "@/lib/photos";

// 自分の出品を取り消す（削除する）。
// 他人の出品は RLS（DB のルール）が拒否するので、ここで消そうとしても何も起きない。
export async function deleteListing(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("listings").delete().eq("id", id).select("photos");
  // 消せた出品の写真も、置き場から消す（Storage のルールで自分のファイルしか消せない）
  const photos = (data ?? []).flatMap((r) => (r.photos as string[] | null) ?? []);
  if (photos.length) await supabase.storage.from(PHOTO_BUCKET).remove(photos);
  redirect("/mypage");
}
