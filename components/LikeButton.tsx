"use client";

import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { useT } from "@/components/LangProvider";

// ハートのボタン。押したらすぐ見た目を変え（楽観的更新）、裏で DB に保存する。
// 失敗したら元に戻す。
export default function LikeButton({
  listingId,
  initialLiked,
  initialCount = 0,
  variant = "icon",
}: {
  listingId: string;
  initialLiked: boolean;
  initialCount?: number; // この本のいいねの数（自分のぶんも含む）
  variant?: "icon" | "full";
}) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [, start] = useTransition();
  const [failed, setFailed] = useState(false);
  const t = useT();

  const toggle = (e: React.MouseEvent) => {
    e.preventDefault(); // カードのリンクに反応しないように
    e.stopPropagation();
    const next = !liked;
    setLiked(next);
    setCount((c) => Math.max(0, c + (next ? 1 : -1)));
    setFailed(false);
    start(async () => {
      const supabase = createClient();
      const { error } = next
        ? await supabase.from("likes").insert({ listing_id: listingId })
        : await supabase.from("likes").delete().eq("listing_id", listingId);
      // 2回押し（すでにいいね済み）は成功とみなす
      if (error && error.code !== "23505") {
        setLiked(!next);
        setCount((c) => Math.max(0, c + (next ? -1 : 1)));
        setFailed(true);
      }
    });
  };

  const heart = (
    <svg
      viewBox="0 0 24 24"
      className={variant === "icon" ? "h-4 w-4" : "h-5 w-5"}
      fill={liked ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 20s-7-4.4-9-8.6C1.6 8.4 3.4 5 6.8 5c2 0 3.4 1.1 4.2 2.4.8-1.3 2.2-2.4 4.2-2.4 3.4 0 5.2 3.4 3.8 6.4-2 4.2-9 8.6-9 8.6z" />
    </svg>
  );

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={liked}
        aria-label={liked ? t.like.remove : t.like.add}
        // 表紙の上に乗るので、値段と同じ黒っぽい丸に。自分が押したら赤、押してなければ白
        className={`flex h-8 min-w-8 items-center justify-center gap-0.5 rounded-full bg-black/60 px-2 backdrop-blur-sm transition active:scale-90 ${
          liked ? "text-rose-300" : "text-white"
        }`}
      >
        {heart}
        {count > 0 && <span className="text-xs font-semibold tabular-nums text-white">{count}</span>}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={liked}
      className={`flex shrink-0 flex-col items-center gap-0.5 rounded-xl border px-3 py-1.5 text-xs transition active:scale-95 ${
        liked
          ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
          : "border-zinc-300 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"
      }`}
    >
      {heart}
      {failed ? t.like.failed : t.like.label(count)}
    </button>
  );
}
