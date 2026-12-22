"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { GRADES } from "@/lib/listings";
import { getT } from "@/lib/i18n-server";

export type ProfileState = { error?: string };

// プロフィール（ニックネーム・学年）を保存する。
// 画面側のチェックは飛ばされることがあるので、ここでもチェックする（DB 側にも制約がある）。
// 書きかえられるのは自分の行だけ（RLS の update ポリシーで id = 自分 のときだけ許可）。
export async function saveProfile(_prev: ProfileState, form: FormData): Promise<ProfileState> {
  const t = await getT();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub as string | undefined;
  if (!uid) redirect("/login");

  // 前後の空白を消し、改行などは空白1つにまとめる
  const nickname = String(form.get("nickname") ?? "").replace(/\s+/g, " ").trim();
  const len = [...nickname].length; // 絵文字なども1文字として数える（DB と同じ数え方）
  if (len < 1 || len > 20) return { error: t.profile.errNickname };

  const gradeRaw = String(form.get("grade") ?? "");
  const grade = gradeRaw === "" ? null : gradeRaw;
  if (grade !== null && !(GRADES as readonly string[]).includes(grade)) return { error: t.profile.errGrade };

  // チェックボックスは、チェックしたときだけ送られてくる
  const email_notify = form.get("email_notify") === "on";

  const { error } = await supabase.from("profiles").update({ nickname, grade, email_notify }).eq("id", uid);
  if (error) return { error: t.profile.errSave };

  // 案内を最後まで見ていない人も、ここでメールを選んだら「選んだ」ことにする
  // （メールは案内を終えた人にだけ送るので、これがないとオンにしても届かない）
  await supabase.from("profiles").update({ onboarded_at: new Date().toISOString() }).eq("id", uid).is("onboarded_at", null);

  redirect("/mypage");
}
