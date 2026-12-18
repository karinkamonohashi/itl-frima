"use client";

import { useState, useTransition } from "react";
import { acceptRequest, cancelTrade, declineRequest, markHandedOver, type ActionResult } from "../actions";
import type { Trade } from "@/lib/trades";
import { useT } from "@/components/LangProvider";

// 取引の状態と立場に応じて、押せるボタンを出す
export default function TradeActions({ trade, iAmBuyer }: { trade: Trade; iAmBuyer: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const t = useT();

  const run = (fn: (id: string) => Promise<ActionResult>) =>
    start(async () => {
      setError(null);
      const r = await fn(trade.id);
      if (r?.error) setError(r.error);
    });

  const primary = "h-11 flex-1 rounded-lg bg-brand-700 text-sm font-semibold text-white disabled:opacity-50 dark:bg-brand-500 dark:text-zinc-950";
  const secondary = "h-11 flex-1 rounded-lg border border-zinc-300 text-sm disabled:opacity-50 dark:border-zinc-700";

  const myDone = iAmBuyer ? trade.buyer_done : trade.seller_done;
  // リクエスト段階の出品者には「お断りする」があるので、中止ボタンは出さない（同じ意味のボタンが2つになるため）
  const canCancel = (trade.status === "requested" && iAmBuyer) || trade.status === "accepted";

  return (
    <div className="space-y-3">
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

      {canCancel &&
        (confirmCancel ? (
          <div className="rounded-lg border border-red-300 p-3 text-sm dark:border-red-900">
            <p>{iAmBuyer && trade.status === "requested" ? t.trade.withdrawConfirm : t.trade.cancelConfirm}</p>
            <div className="mt-2 flex gap-3">
              <button disabled={pending} onClick={() => run(cancelTrade)} className="rounded-full bg-red-700 px-4 py-1.5 font-bold text-white disabled:opacity-50">
                {t.trade.cancelDo}
              </button>
              <button onClick={() => setConfirmCancel(false)} className="underline">
                {t.common.cancel}
              </button>
            </div>
          </div>
        ) : (
          <button onClick={() => setConfirmCancel(true)} className="text-sm text-red-700 underline dark:text-red-400">
            {iAmBuyer && trade.status === "requested" ? t.trade.withdraw : t.trade.cancel}
          </button>
        ))}

      {error && <p className="text-sm text-red-700 dark:text-red-400">{error}</p>}
    </div>
  );
}
