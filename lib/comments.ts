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
