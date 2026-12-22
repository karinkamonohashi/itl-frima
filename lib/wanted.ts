import { createClient } from "@/lib/supabase/server";

export type WantedPost = {
  id: string;
  author_id: string;
  course: string | null;
  title: string | null;
  note: string | null;
  created_at: string;
  expires_at: string;
  author: { nickname: string | null } | null;
};

// 「探しています」の一覧（新しい順）。閉じたもの・期限切れは出さない
export async function listWanted(limit = 50) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wanted_posts")
    .select("id, author_id, course, title, note, created_at, expires_at, author:profiles!wanted_posts_author_id_fkey(nickname)")
    .eq("status", "open")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) return []; // DB の準備前などは、なしとして表示する
  return (data ?? []) as unknown as WantedPost[];
}

// 出品画面へのリンク（授業名と教科書名を入れた状態で開く）
export function sellHref(w: Pick<WantedPost, "course" | "title">) {
  const p = new URLSearchParams();
  if (w.course) p.set("course", w.course);
  if (w.title) p.set("title", w.title);
  return `/sell?${p.toString()}`;
}
