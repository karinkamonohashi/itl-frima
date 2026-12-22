"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n-server";

export type WantedState = { error?: string; posted?: boolean };

// 文字を取り出して前後の空白を消す。空なら null
function text(form: FormData, key: string, max: number) {
  const v = String(form.get(key) ?? "").trim();
  return v ? [...v].slice(0, max).join("") : null;
}

// 「探しています」を書く。
// 画面側のチェックは飛ばされることがあるので、ここでもチェックする（DB 側にも制約とルールがある）
export async function createWanted(_prev: WantedState, form: FormData): Promise<WantedState> {
  const t = await getT();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/login");

  const course = text(form, "course", 60);
  const title = text(form, "title", 100);
  const note = text(form, "note", 200);
  if (!course && !title) return { error: t.wanted.errWhat };

  // 10件までのルールにかかったかを、先に数えて分かりやすく伝える
  const { data: n } = await supabase.rpc("my_open_wanted_count");
  if (typeof n === "number" && n >= 10) return { error: t.wanted.errLimit };

  const { error } = await supabase.from("wanted_posts").insert({ course, title, note });
  if (error) return { error: t.wanted.errSave };
  revalidatePath("/wanted");
  revalidatePath("/");
  return { posted: true };
}

// 見つかったので閉じる（本人のものだけ。ほかの人のものは DB のルールで変えられない）
export async function closeWanted(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("wanted_posts").update({ status: "closed" }).eq("id", id);
  revalidatePath("/wanted");
  revalidatePath("/");
  return { error: error ? (await getT()).wanted.errSave : undefined };
}
