import { createClient } from "@/lib/supabase/server";
import { COMMENT_COLS, type ListingComment } from "@/lib/comments-shared";

export type { ListingComment };

// 1つの本のコメントを、古い順に
export async function listComments(listingId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("listing_comments")
    .select(COMMENT_COLS)
    .eq("listing_id", listingId)
    .order("created_at", { ascending: true });
  if (error) return []; // DB の準備前などは、コメントなしとして表示する
  return (data ?? []) as unknown as ListingComment[];
}

// 自分の出品に、ほかの人がつけた新しいコメント（マイページのお知らせ用）
export async function listCommentsOnMyListings(userId: string, limit = 5) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("listing_comments")
    .select(`${COMMENT_COLS}, listing:listings!inner(id, title, course, seller_id)`)
    .eq("listing.seller_id", userId)
    .neq("author_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) return [];
  return (data ?? []) as unknown as (ListingComment & {
    listing: { id: string; title: string; course: string | null; seller_id: string };
  })[];
}
