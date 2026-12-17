// いいね（あとで見たい教科書）を DB から読む関数
import { createClient } from "@/lib/supabase/server";
import type { Listing } from "@/lib/listings";

// 自分がいいねした出品の id の集まり（一覧のハートを塗るのに使う）
export async function getMyLikedIds() {
  const supabase = await createClient();
  const { data } = await supabase.from("likes").select("listing_id").limit(500);
  // likes テーブルがまだない（0003 未実行）ときも、画面は壊さず「いいねなし」にする
  return new Set((data ?? []).map((r) => r.listing_id as string));
}

// いいねした出品の一覧（新しくいいねした順）
export async function listMyLikes() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("likes")
    .select(
      "created_at, listing:listings(id, seller_id, title, author, isbn, course, professor, category, condition, price, price_type, pay_method, meet_place, description, status, created_at)",
    )
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  // 出品者が非公開にした本は RLS で listing が null になるので除く
  return (data ?? []).map((r) => r.listing as unknown as Listing | null).filter((l): l is Listing => !!l);
}

// 出品ごとのいいねの数（だれが押したかは返ってこない。supabase/migrations/0005 を参照）
export async function getLikeCounts(ids: string[]) {
  const counts = new Map<string, number>();
  if (ids.length === 0) return counts;
  const supabase = await createClient();
  const { data } = await supabase.rpc("like_counts", { ids });
  // 0005 未実行のときも、画面は壊さず「数なし」にする
  for (const r of (data ?? []) as { listing_id: string; n: number }[]) counts.set(r.listing_id, r.n);
  return counts;
}
