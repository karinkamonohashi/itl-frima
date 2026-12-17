"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { error?: string };

// DB の関数（supabase/migrations/0002）を呼ぶ。
// 誰が何をしていいかの確認は DB 側の関数がやるので、ここでは呼ぶだけ。
async function call(fn: string, args: Record<string, string | number>) {
  const supabase = await createClient();
  return supabase.rpc(fn, args);
}

export async function requestListing(listingId: string): Promise<ActionResult> {
  const { data, error } = await call("request_listing", { p_listing_id: listingId });
  if (error) return { error: error.message };
  redirect(`/trades/${data}`);
}

async function step(fn: string, txId: string): Promise<ActionResult> {
  const { error } = await call(fn, { p_tx_id: txId });
  if (error) return { error: error.message };
  redirect(`/trades/${txId}`);
}

export async function acceptRequest(txId: string) {
  return step("accept_request", txId);
}
export async function declineRequest(txId: string) {
  return step("decline_request", txId);
}
export async function cancelTrade(txId: string) {
  return step("cancel_transaction", txId);
}
export async function markHandedOver(txId: string) {
  return step("mark_handed_over", txId);
}

// 無料の本を受け取る人が、任意でお礼を送る（0 = ありがとうだけ伝える）。supabase/migrations/0008
export async function sendThanks(txId: string, amount: number): Promise<ActionResult> {
  if (!Number.isInteger(amount) || amount < 0 || amount > 5000) return { error: "お礼の金額は 0〜5,000 円にしてください" };
  const { error } = await call("send_thanks", { p_tx_id: txId, p_amount: amount });
  if (error) return { error: error.message };
  redirect(`/trades/${txId}`);
}
