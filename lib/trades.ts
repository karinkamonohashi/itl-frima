// 取引（「欲しい！」リクエスト）とチャットのデータを DB から読む関数
import { cache } from "react";
import type { Dict } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import type { PayMethod } from "@/lib/listings";

export type TradeStatus = "requested" | "accepted" | "declined" | "cancelled" | "completed";

export type Trade = {
  id: string;
  listing_id: string;
  buyer_id: string;
  seller_id: string;
  status: TradeStatus;
  buyer_done: boolean;
  seller_done: boolean;
  thanks_amount: number | null; // お礼（null = まだ／0 = ありがとうだけ／1以上 = PayPay で送る金額）
  created_at: string;
  updated_at: string;
  listing: {
    id: string;
    title: string;
    price: number;
    pay_method: PayMethod;
    photos: string[];
  } | null;
  buyer: { nickname: string | null } | null;
  seller: { nickname: string | null } | null;
};

export type Message = {
  id: string;
  transaction_id: string;
  sender_id: string;
  body: string;
  // user = 人が書いた／system = アプリからのお知らせ／place = 待ち合わせ場所のピン／photo = 写真
  kind: "user" | "system" | "place" | "photo";
  pin_x: number | null; // place のときだけ。1階マップ上の位置
  pin_y: number | null;
  photo?: string | null; // photo のときだけ。chat-photos 置き場のパス
  created_at: string;
};

// 買い手・売り手のプロフィールを、それぞれ別の名前で一緒に取ってくる
const TRADE_COLUMNS =
  "id, listing_id, buyer_id, seller_id, status, buyer_done, seller_done, thanks_amount, created_at, updated_at, " +
  "listing:listings(id, title, price, pay_method, photos), " +
  "buyer:profiles!transactions_buyer_fk(nickname), " +
  "seller:profiles!transactions_seller_fk(nickname)";

// 自分が関わる取引の一覧（RLS により、自分が当事者のものしか返ってこない）
export async function listMyTrades() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select(TRADE_COLUMNS)
    .order("updated_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  const trades = (data ?? []) as unknown as Trade[];

  // 各取引の最新メッセージ
  const last = new Map<string, Message>();
  if (trades.length) {
    const { data: msgs } = await supabase
      .from("messages")
      .select("id, transaction_id, sender_id, body, kind, pin_x, pin_y, photo, created_at")
      .in("transaction_id", trades.map((t) => t.id))
      .order("created_at", { ascending: false })
      .limit(300);
    for (const m of (msgs ?? []) as Message[]) if (!last.has(m.transaction_id)) last.set(m.transaction_id, m);
  }
  return trades.map((t) => ({ ...t, lastMessage: last.get(t.id) ?? null }));
}

export async function getTrade(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("transactions").select(TRADE_COLUMNS).eq("id", id).maybeSingle();
  // id の形が正しくない（22P02）なら「見つかりません」。それ以外の失敗は「読み込めなかった」なので、エラー画面へ
  if (error && error.code !== "22P02") throw error;
  if (!data) return null;
  const { data: msgs } = await supabase
    .from("messages")
    .select("id, transaction_id, sender_id, body, kind, pin_x, pin_y, photo, created_at")
    .eq("transaction_id", id)
    .order("created_at", { ascending: true })
    .limit(500);
  return { trade: data as unknown as Trade, messages: (msgs ?? []) as Message[] };
}

// この出品について、自分（買い手）の進行中の取引があればその id
export async function findMyActiveTrade(listingId: string, userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("transactions")
    .select("id")
    .eq("listing_id", listingId)
    .eq("buyer_id", userId)
    .in("status", ["requested", "accepted"])
    .maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

// この出品に届いている取引（売り手用）
export async function listTradesForListing(listingId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("transactions")
    .select("id, status")
    .eq("listing_id", listingId)
    .in("status", ["requested", "accepted"]);
  return (data ?? []) as { id: string; status: TradeStatus }[];
}

// 立場（買い手か売り手か）によって変わる、状態の説明
export function statusLabel(t: Pick<Trade, "status" | "buyer_done" | "seller_done">, iAmBuyer: boolean, d: Dict) {
  const s = d.trades.stage;
  switch (t.status) {
    case "requested":
      return iAmBuyer ? s.requestedBuyer : s.requestedSeller;
    case "accepted": {
      const myDone = iAmBuyer ? t.buyer_done : t.seller_done;
      const theirDone = iAmBuyer ? t.seller_done : t.buyer_done;
      if (myDone) return s.waitingOther;
      if (theirDone) return s.pressDone;
      return s.accepted;
    }
    case "completed":
      return s.completed;
    case "declined":
      return iAmBuyer ? s.declinedBuyer : s.declinedSeller;
    case "cancelled":
      return s.cancelled;
  }
}

// 自分が次に何かする必要があるか（リクエストに答える／受け渡し済みを押す）
export function needsMyAction(t: Pick<Trade, "status" | "buyer_id" | "buyer_done" | "seller_done">, userId: string) {
  const iAmBuyer = t.buyer_id === userId;
  return (t.status === "requested" && !iAmBuyer) || (t.status === "accepted" && !(iAmBuyer ? t.buyer_done : t.seller_done));
}

// 下のメニューのバッジ用：自分の対応待ちの取引の数
export const countTradesNeedingMe = cache(async (userId: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("transactions")
    .select("status, buyer_id, buyer_done, seller_done")
    .in("status", ["requested", "accepted"])
    .limit(100);
  return ((data ?? []) as Pick<Trade, "status" | "buyer_id" | "buyer_done" | "seller_done">[]).filter((t) =>
    needsMyAction(t, userId),
  ).length;
});

export function isActive(status: TradeStatus) {
  return status === "requested" || status === "accepted";
}
