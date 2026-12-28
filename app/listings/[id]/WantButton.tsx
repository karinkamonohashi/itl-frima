"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { requestListing } from "@/app/trades/actions";
import { useT } from "@/components/LangProvider";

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
  const t = useT();

  const bar = (child: React.ReactNode) => (
    <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 border-t border-zinc-200 bg-surface/95 px-4 pb-2.5 pt-3 backdrop-blur dark:border-zinc-800 md:static md:mt-6 md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
      <div className="mx-auto max-w-5xl md:max-w-none">{child}</div>
    </div>
  );
  const btn = "flex h-12 w-full items-center justify-center rounded-xl text-[15px] font-bold transition active:scale-[0.99]";
  const primary = `${btn} bg-brand-700 text-white hover:bg-brand-800 disabled:opacity-50 dark:bg-brand-400 dark:text-brand-950 dark:hover:bg-brand-300`;

  if (isMine) {
    return bar(
      <Link href="/trades" className={`${btn} border border-brand-700 text-brand-800 hover:bg-zinc-50 dark:border-brand-400 dark:text-brand-300 dark:hover:bg-zinc-900`}>
        {requestCount > 0 ? t.want.requests(requestCount) : t.want.mine}
      </Link>,
    );
  }

  if (myTradeId) {
    return bar(
      <Link href={`/trades/${myTradeId}`} className={primary}>
        {t.want.viewTrade}
      </Link>,
    );
  }

  if (status !== "open") {
    return bar(
      <button disabled className={`${btn} cursor-not-allowed bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400`}>
        {status === "reserved" ? t.want.otherTrade : t.want.unavailable}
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
        {pending ? t.common.sending : t.want.want}
      </button>
      {error ? (
        <p className="mt-1.5 text-center text-xs text-red-700 dark:text-red-400">{error}</p>
      ) : (
        <p className="mt-1.5 text-center text-xs text-zinc-500">{t.want.hint}</p>
      )}
    </>,
  );
}
