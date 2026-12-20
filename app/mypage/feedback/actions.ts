"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n-server";

export type FeedbackState = { error?: string; sent?: boolean };

const KINDS = ["bug", "idea", "other"];

// ご意見・不具合の報告を送る。
// 画面側のチェックは飛ばされることがあるので、ここでもチェックする（DB 側にも制約とルールがある）。
// 送ったものはアプリからは誰も読めない。運営が Supabase の管理画面で読む。
export async function sendFeedback(_prev: FeedbackState, form: FormData): Promise<FeedbackState> {
  const t = await getT();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub as string | undefined;
  if (!uid) redirect("/login");

  const kind = String(form.get("kind") ?? "");
  if (!KINDS.includes(kind)) return { error: t.feedback.errKind };

  const body = String(form.get("body") ?? "").trim();
  const len = [...body].length; // 絵文字なども1文字として数える（DB と同じ数え方）
  if (len < 1 || len > 1000) return { error: t.feedback.errBody };

  // 機種とブラウザの種類（不具合を直す手がかり）。長すぎる分は切る
  const userAgent = String(form.get("ua") ?? "").slice(0, 300) || null;

  // 送るだけで、読み返さない（読むルールがないので .select() をつけると失敗する）
  const { error } = await supabase.from("feedback").insert({ kind, body, user_agent: userAgent });
  if (error) return { error: t.feedback.errSave };
  return { sent: true };
}
