"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { error?: string };

// DB の関数（supabase/migrations/0002）を呼ぶ。
// 誰が何をしていいかの確認は DB 側の関数がやるので、ここでは呼ぶだけ。
async function call(fn: string, args: Record<string, string>) {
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
