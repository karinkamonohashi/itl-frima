"use client";

import { useState, useTransition } from "react";
import { acceptRequest, declineRequest, markHandedOver, type ActionResult } from "../actions";
import type { Trade } from "@/lib/trades";
import { useT } from "@/components/LangProvider";

// 取引の状態と立場に応じて、今押すボタンだけを出す（中止は右上の ⋯ メニューの中）
export default function TradeActions({ trade, iAmBuyer }: { trade: Trade; iAmBuyer: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const t = useT();

  const run = (fn: (id: string) => Promise<ActionResult>) =>
    start(async () => {
      setError(null);
      const r = await fn(trade.id);
      if (r?.error) setError(r.error);
    });

  const primary =
    "h-12 flex-1 rounded-xl bg-brand-700 text-[15px] font-bold text-white transition hover:bg-brand-800 active:scale-[0.99] disabled:opacity-50 dark:bg-brand-400 dark:text-brand-950 dark:hover:bg-brand-300";
  const secondary =
    "h-12 flex-1 rounded-xl border border-zinc-300 bg-surface text-[15px] font-bold transition active:scale-[0.99] disabled:opacity-50 dark:border-zinc-700";

  const myDone = iAmBuyer ? trade.buyer_done : trade.seller_done;

  return (
    <div className="space-y-2">
      {trade.status === "requested" && !iAmBuyer && (
        <div className="flex gap-3">
          <button disabled={pending} onClick={() => run(acceptRequest)} className={primary}>
            {t.trade.accept}
          </button>
          <button disabled={pending} onClick={() => run(declineRequest)} className={secondary}>
            {t.trade.decline}
          </button>
        </div>
      )}

      {trade.status === "accepted" && !myDone && (
        <button disabled={pending} onClick={() => run(markHandedOver)} className={`${primary} w-full`}>
          {(trade.listing?.price ?? 0) > 0
            ? iAmBuyer
              ? t.trade.donePaid
              : t.trade.doneSold
              : iAmBuyer
                ? t.trade.doneReceived
                : t.trade.doneGave}
        </button>
      )}

      {error && <p className="text-sm text-red-700 dark:text-red-400">{error}</p>}
    </div>
  );
}
