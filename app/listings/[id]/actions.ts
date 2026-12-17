"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// 自分の出品を取り消す（削除する）。
// 他人の出品は RLS（DB のルール）が拒否するので、ここで消そうとしても何も起きない。
export async function deleteListing(id: string) {
  const supabase = await createClient();
  await supabase.from("listings").delete().eq("id", id);
  redirect("/mypage");
}
