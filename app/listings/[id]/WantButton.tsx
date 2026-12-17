"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { requestListing } from "@/app/trades/actions";

// 出品詳細の下に固定で出るボタン
export default function WantButton({
  listingId,
  status,
  isMine,
  myTradeId,
  requestCount,
}: {
  listingId: string;
  status: "open" | "reserved" | "sold" | "hidden";
  isMine: boolean;
  myTradeId: string | null; // 自分（買い手）の進行中の取引
  requestCount: number; // 売り手用：届いているリクエストの数
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const bar = (child: React.ReactNode) => (
    <div className="fixed inset-x-0 bottom-16 z-10 border-t border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
      <div className="mx-auto max-w-3xl">{child}</div>
    </div>
  );
  const btn = "block w-full rounded-full py-3 text-center font-bold";
  const primary = `${btn} bg-emerald-700 text-white disabled:opacity-50 dark:bg-emerald-500 dark:text-zinc-950`;

  if (isMine) {
    return bar(
      <Link href="/trades" className={`${btn} border border-emerald-700 text-emerald-800 dark:border-emerald-500 dark:text-emerald-300`}>
        {requestCount > 0 ? `リクエストが${requestCount}件あります → やりとりへ` : "あなたの出品です（やりとりを見る）"}
      </Link>,
    );
  }

  if (myTradeId) {
    return bar(
      <Link href={`/trades/${myTradeId}`} className={primary}>
        やりとりを見る
      </Link>,
    );
  }

  if (status !== "open") {
    return bar(
      <button disabled className={`${btn} bg-zinc-300 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400`}>
        {status === "reserved" ? "ほかの人と取引中です" : "現在は取引できません"}
      </button>,
    );
  }

  return bar(
    <>
      <button
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await requestListing(listingId);
            if (r?.error) setError(r.error);
          })
        }
        className={primary}
      >
        {pending ? "送信中…" : "欲しい！"}
      </button>
      {error ? (
        <p className="mt-2 text-center text-xs text-red-700 dark:text-red-400">{error}</p>
      ) : (
        <p className="mt-2 text-center text-xs text-zinc-500">出品者が承認すると、チャットで受け渡しの日時を決められます。</p>
      )}
    </>,
  );
}
