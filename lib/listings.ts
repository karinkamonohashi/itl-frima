// 出品データの型と、DB（Supabase の listings テーブル）から読む関数。
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export const CATEGORIES = ["情報技術", "法・政策", "国際・社会", "英語・語学", "数理・教養"] as const;
export const CONDITIONS = ["新品同様", "書き込み少し", "書き込み多め"] as const;
export const GRADES = ["1年", "2年", "3年", "4年", "その他"] as const;

export type ListingStatus = "open" | "reserved" | "sold" | "hidden";
export type PriceType = "fixed" | "thanks"; // 値段を決める／お気持ち（買う人が自由に決める）
export type PayMethod = "any" | "paypay" | "cash";

export const PAY_METHOD_LABELS: Record<PayMethod, string> = {
  any: "PayPay・現金どちらでもOK",
  paypay: "PayPay",
  cash: "現金",
};

export type Listing = {
  id: string;
  seller_id: string;
  title: string;
  author: string | null;
  isbn: string | null;
  course: string | null;
  professor: string | null;
  category: string | null;
  condition: string;
  price: number;
  price_type: PriceType;
  pay_method: PayMethod;
  meet_place: string;
  description: string | null;
  status: ListingStatus;
  created_at: string;
  seller?: { nickname: string | null; grade: string | null } | null;
};

const COLUMNS =
  "id, seller_id, title, author, isbn, course, professor, category, condition, price, price_type, pay_method, meet_place, description, status, created_at";

// 今ログインしている人のID（ログインしていなければ null）
// cache で包むと、1回の表示の中で何度呼んでも確認は1回だけで済む（速くなる）
export const getCurrentUserId = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return (data?.claims?.sub as string | undefined) ?? null;
});

export type ListOptions = {
  q?: string;
  category?: string;
  sort?: "new" | "cheap";
  openOnly?: boolean; // 販売中のみ
  freeOnly?: boolean; // 無料のみ
  thanksOnly?: boolean; // お気持ちのみ
};

// 一覧と検索。q は書名・著者・授業名・先生名のどれかに含まれていればヒット
export async function listListings({ q, category, sort = "new", openOnly, freeOnly, thanksOnly }: ListOptions) {
  const supabase = await createClient();
  let query = supabase.from("listings").select(COLUMNS).neq("status", "hidden");

  if (category) query = query.eq("category", category);
  if (openOnly) query = query.eq("status", "open");
  if (freeOnly) query = query.eq("price_type", "fixed").eq("price", 0);
  if (thanksOnly) query = query.eq("price_type", "thanks");

  // 検索ワードから、検索の書き方を壊す記号を取り除く
  const word = (q ?? "").replace(/[,()%*\\]/g, " ").trim();
  if (word) {
    const p = `%${word}%`;
    query = query.or(`title.ilike.${p},author.ilike.${p},course.ilike.${p},professor.ilike.${p}`);
  }

  query =
    sort === "cheap"
      ? query.order("price", { ascending: true }).order("created_at", { ascending: false })
      : query.order("created_at", { ascending: false });

  const { data, error } = await query.limit(60);
  if (error) throw error;
  return (data ?? []) as Listing[];
}

// 出品から3日以内なら「NEW」
export function isNew(iso: string) {
  return Date.now() - new Date(iso).getTime() < 3 * 86400 * 1000;
}

export async function getListing(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("listings")
    .select(`${COLUMNS}, seller:profiles(nickname, grade)`)
    .eq("id", id)
    .maybeSingle();
  if (error) return null; // id の形が正しくないときなど
  return data as Listing | null;
}

export async function listMyListings(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("listings")
    .select(COLUMNS)
    .eq("seller_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Listing[];
}

const yen = (n: number) => `¥${n.toLocaleString("ja-JP")}`;

// 値段の表示。お気持ちなら「お気持ち」（目安があれば別に出す）
export function formatPrice(price: number, priceType: PriceType = "fixed") {
  if (priceType === "thanks") return "お気持ち";
  return price === 0 ? "無料" : yen(price);
}

// お気持ちの目安（なければ null）
export function thanksHint(price: number, priceType: PriceType = "fixed") {
  return priceType === "thanks" && price > 0 ? `目安 ${yen(price)}` : null;
}

// 「12分前」のような表示
export function timeAgo(iso: string) {
  const sec = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (sec < 60) return "たった今";
  if (sec < 3600) return `${Math.floor(sec / 60)}分前`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}時間前`;
  if (sec < 86400 * 30) return `${Math.floor(sec / 86400)}日前`;
  return new Date(iso).toLocaleDateString("ja-JP");
}

// 写真がまだないので、出品ごとに決まった色の表紙を描く
const COVER_COLORS = ["#1f4e79", "#2e7d5b", "#b3541e", "#6a3d9a", "#7a1f2b", "#0e6b8a", "#a0476f", "#3d5a1f", "#c27c0e", "#24476b"];
export function coverColor(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COVER_COLORS[h % COVER_COLORS.length];
}
