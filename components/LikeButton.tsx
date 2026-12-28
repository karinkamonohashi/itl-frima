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
        {count > 0 && <span className="text-xs font-bold tabular-nums text-white md:text-sm">{count}</span>}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={liked}
      className={`flex h-14 min-w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border px-3 text-xs transition active:scale-95 ${
        liked
          ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
          : "border-zinc-300 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
      }`}
    >
      {heart}
      {failed ? t.like.failed : t.like.label(count)}
    </button>
  );
}

// ハートの形。filled なら色でぬり、そうでなければ線だけ
export function HeartIcon({ filled, className = "h-[22px] w-[22px] md:h-6 md:w-6" }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={filled ? "currentColor" : "none"} stroke={filled ? "currentColor" : "white"} strokeWidth="2" strokeLinejoin="round" aria-hidden>
      <path d="M12 20.5C12 20.5 3 15 3 8.8 3 6.1 5.1 4 7.7 4c1.8 0 3.3 1 4.3 2.4C13 5 14.5 4 16.3 4 18.9 4 21 6.1 21 8.8 21 15 12 20.5 12 20.5z" />
    </svg>
  );
}
