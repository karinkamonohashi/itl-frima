import { createClient } from "@/lib/supabase/server";

export type NotificationKind =
  | "request" | "accepted" | "declined" | "message" | "handed" | "completed" | "cancelled" | "comment" | "reply";

export type Notification = {
  id: number;
  kind: NotificationKind;
  listing_id: string;
  trade_id: string | null;
  count: number;
  created_at: string;
  read_at: string | null;
  listing: { title: string; course: string | null } | null;
  actor: { nickname: string | null } | null;
};

// 自分のお知らせ（新しい順）。見られるのは本人の分だけ（RLS）
export async function listNotifications(limit = 50) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("id, kind, listing_id, trade_id, count, created_at, read_at, listing:listings(title, course), actor:profiles!notifications_actor_id_fkey(nickname)")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) return []; // DB の準備前などは、お知らせなしとして表示する
  return (data ?? []) as unknown as Notification[];
}

// 読んでいないお知らせの数（🔔 の赤い点用）
export async function countUnreadNotifications() {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  return error ? 0 : (count ?? 0);
}

// 押したときに飛ぶ先
export function notificationHref(n: Pick<Notification, "kind" | "listing_id" | "trade_id">) {
  if (n.trade_id) return `/trades/${n.trade_id}`;
  return `/listings/${n.listing_id}#comments`;
}
