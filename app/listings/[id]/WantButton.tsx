"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { requestListing } from "@/app/trades/actions";
import { useT } from "@/components/LangProvider";
import { useSafely } from "@/lib/use-safely";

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
  const safely = useSafely();

  const bar = (child: React.ReactNode) => (
    <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 border-t border-zinc-200 bg-surface/95 px-4 py-3 backdrop-blur dark:border-zinc-800 md:static md:mt-6 md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
      <div className="mx-auto max-w-5xl md:max-w-none">{child}</div>
    </div>
  );
  const btn = "flex h-11 w-full items-center justify-center rounded-lg text-sm font-semibold";
  const primary = `${btn} bg-brand-700 text-white disabled:opacity-50 dark:bg-brand-500 dark:text-zinc-950`;

  if (isMine) {
    return bar(
      <Link href="/trades" data-guide={requestCount > 0 ? "requests" : undefined} className={`${btn} border border-brand-700 text-brand-800 dark:border-brand-500 dark:text-brand-300`}>
        {requestCount > 0 ? t.want.requests(requestCount) : t.want.mine}
      </Link>,
    );
  }

  if (myTradeId) {
    return bar(
      <Link href={`/trades/${myTradeId}`} data-guide="want" className={primary}>
        {t.want.viewTrade}
      </Link>,
    );
  }

  if (status !== "open") {
    return bar(
      <button disabled className={`${btn} bg-zinc-300 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400`}>
        {status === "reserved" ? t.want.otherTrade : t.want.unavailable}
      </button>,
    );
  }

  return bar(
    <>
      <button
        data-guide="want"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const r = await safely(() => requestListing(listingId));
            if (r?.error) setError(r.error);
          })
        }
        className={primary}
      >
        {pending ? t.common.sending : t.want.want}
      </button>
      {error ? (
        <p className="mt-2 text-center text-xs text-red-700 dark:text-red-400">{error}</p>
      ) : (
        <p className="mt-2 text-center text-xs text-zinc-500">{t.want.hint}</p>
      )}
    </>,
  );
}
