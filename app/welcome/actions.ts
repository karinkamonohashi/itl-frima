"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n-server";

export type WelcomeState = { error?: string };

// 初めての人向けの案内の最後：ニックネーム（決めた人だけ）とメールの受け取りを保存して、はじめる。
// 書きかえられるのは自分の行だけ（RLS の update ポリシーで id = 自分 のときだけ許可）。
export async function finishWelcome(_prev: WelcomeState, form: FormData): Promise<WelcomeState> {
  const t = await getT();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub as string | undefined;
  if (!uid) redirect("/login");

  const update: { onboarded_at: string; email_notify: boolean; nickname?: string } = {
    onboarded_at: new Date().toISOString(),
    email_notify: form.get("email_notify") === "yes",
  };
  // ニックネームは、入れた人だけ保存する（「あとで決める」なら空のまま）
  const nickname = String(form.get("nickname") ?? "").replace(/\s+/g, " ").trim();
  const len = [...nickname].length;
  if (len >= 1 && len <= 20) update.nickname = nickname;

  const { error } = await supabase.from("profiles").update(update).eq("id", uid);
  if (error) return { error: t.welcome.errSave };
  redirect("/");
}
