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

  const heart = variant === "icon" ? <HeartIcon filled={liked} /> : <HeartIcon filled={liked} className="h-5 w-5" />;

  if (variant === "icon") {
    // 一覧の表紙の右上に乗るハート。メルカリと同じく背景の丸はなし。
    // どんな表紙の上でも見えるよう、白いハートに影をつける。押したら赤くぬる
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={liked}
        aria-label={liked ? t.like.remove : t.like.add}
        className={`flex h-9 min-w-9 items-center justify-center gap-0.5 px-1.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)] transition active:scale-90 ${
          liked ? "text-sold" : "text-white"
        }`}
      >
        {heart}
        {count > 0 && <span className="text-xs font-bold tabular-nums text-white">{count}</span>}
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

// ハートの形。filled なら色でぬり、そうでなければ線だけ
export function HeartIcon({ filled, className = "h-[22px] w-[22px]" }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={filled ? "currentColor" : "none"} stroke={filled ? "currentColor" : "white"} strokeWidth="2" strokeLinejoin="round" aria-hidden>
      <path d="M12 20s-7-4.4-9-8.6C1.6 8.4 3.4 5 6.8 5c2 0 3.4 1.1 4.2 2.4.8-1.3 2.2-2.4 4.2-2.4 3.4 0 5.2 3.4 3.8 6.4-2 4.2-9 8.6-9 8.6z" />
    </svg>
  );
}
