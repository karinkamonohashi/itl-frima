// 出品へのコメントの型と定数（ブラウザ側とサーバー側の両方で使う）
// 出品へのコメント（質問）。誰が読めるか・書けるかは DB のルール（RLS）が決める
export type ListingComment = {
  id: string;
  listing_id: string;
  author_id: string;
  body: string;
  created_at: string;
  author?: { nickname: string | null; avatar: string | null } | null;
};

export const COMMENT_COLS = "id, listing_id, author_id, body, created_at, author:profiles(nickname, avatar)";
export const COMMENT_MAX = 500;

