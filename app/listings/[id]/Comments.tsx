"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLang } from "@/components/LangProvider";
import { dict, timeAgo } from "@/lib/i18n";
import { COMMENT_COLS, COMMENT_MAX, type ListingComment } from "@/lib/comments-shared";

// 商品ページの下のコメント欄（メルカリと同じく、みんなに見える質問と答え）
export default function Comments({
  listingId,
  userId,
  sellerId,
  canWrite,
  initial,
}: {
  listingId: string;
  userId: string;
  sellerId: string;
  canWrite: boolean; // 出品中・取引中の本だけ書ける（取引が終わったら読むだけ）
  initial: ListingComment[];
}) {
  const [comments, setComments] = useState(initial);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lang = useLang();
  const t = dict(lang);
  const c = t.comments;

  // コメントを見たので、この本のコメントのお知らせメールは送らない
  useEffect(() => {
    // .then() をつけないと送られない（Supabase の rpc は、結果を待つときに初めて送る作り）
    void createClient().rpc("mark_notifications_seen", { p_kind: "comment", p_ref: listingId }).then(() => {});
  }, [listingId]);

  async function post(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    const { data, error } = await createClient()
      .from("listing_comments")
      .insert({ listing_id: listingId, body })
      .select(COMMENT_COLS)
      .single();
    setSending(false);
    if (error) {
      setError(c.failed);
      return;
    }
    setText("");
    setComments((prev) => [...prev, data as unknown as ListingComment]);
  }

  async function remove(id: string) {
    if (!confirm(c.deleteConfirm)) return;
    // 消せたかどうかは、消えた行が返ってくるかで確かめる（ルールで断られると 0 行になる）
    const { data, error } = await createClient().from("listing_comments").delete().eq("id", id).select("id");
    if (error || !data?.length) {
      setError(c.deleteFailed);
      return;
    }
    setComments((prev) => prev.filter((x) => x.id !== id));
  }

  return (
    <section className="mt-7 scroll-mt-20 border-t border-zinc-200 pt-6 dark:border-zinc-800" id="comments">
      <h2 className="text-[17px] font-bold md:text-xl">{c.title(comments.length)}</h2>

      {comments.length === 0 ? (
        <p className="mt-3 text-sm text-zinc-500">{c.empty}</p>
      ) : (
        <ul className="mt-3 space-y-4">
          {comments.map((m) => {
            const name = m.author?.nickname || t.common.someStudent;
            const isSeller = m.author_id === sellerId;
            const canDelete = m.author_id === userId || sellerId === userId;
            return (
              <li key={m.id} className="flex gap-3">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                    isSeller ? "bg-brand-700 text-white dark:bg-zinc-600" : "bg-zinc-200 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-100"
                  }`}
                  aria-hidden
                >
                  {name.slice(0, 1)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-2 text-xs text-zinc-500">
                    <span className="font-semibold text-zinc-800 dark:text-zinc-200">{name}</span>
                    {isSeller && (
                      <span className="rounded bg-brand-100 px-1.5 py-0.5 font-bold text-brand-800 dark:bg-brand-900/60 dark:text-brand-200">
                        {c.seller}
                      </span>
                    )}
                    <span suppressHydrationWarning>{timeAgo(m.created_at, lang)}</span>
                    {canDelete && (
                      <button type="button" onClick={() => void remove(m.id)} className="tap ml-auto underline">
                        {c.delete}
                      </button>
                    )}
                  </p>
                  <p
                    className={`mt-1 inline-block max-w-full whitespace-pre-wrap break-words rounded-2xl rounded-tl-sm px-3 py-2 text-sm ${
                      isSeller ? "bg-brand-50 dark:bg-brand-950/50" : "bg-zinc-100 dark:bg-zinc-800"
                    }`}
                  >
                    {m.body}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {canWrite ? (
        <form onSubmit={post} className="mt-5">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={COMMENT_MAX}
            rows={3}
            placeholder={c.placeholder}
            aria-label={c.placeholder}
            className="field block w-full resize-y rounded-xl px-3 py-2.5 text-base"
          />
          <p className="mt-1.5 text-xs text-zinc-500">{c.note}</p>
          <div className="mt-2 flex items-center justify-end gap-3">
            <span className="text-xs tabular-nums text-zinc-500">
              {[...text].length}/{COMMENT_MAX}
            </span>
            <button
              disabled={sending || !text.trim()}
              className="h-11 rounded-full bg-brand-700 px-5 text-sm font-bold text-white transition active:scale-[0.98] disabled:opacity-40 dark:bg-brand-400 dark:text-brand-950"
            >
              {sending ? c.sending : c.submit}
            </button>
          </div>
        </form>
      ) : (
        <p className="mt-4 text-sm text-zinc-500">{c.closed}</p>
      )}
      {error && (
        <p className="mt-2 text-sm text-red-700 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
