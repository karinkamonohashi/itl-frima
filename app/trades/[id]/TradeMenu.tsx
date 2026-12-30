"use client";

import { useState, useTransition } from "react";
import { cancelTrade } from "../actions";
import type { Trade } from "@/lib/trades";
import { useT } from "@/components/LangProvider";
import { useSafely } from "@/lib/use-safely";

// 本の帯の右にある「⋯」。押し間違えると困る「取引を中止する」は、ここにしまっておく
// （出すかどうかは page.tsx の canCancel で決める）
export default function TradeMenu({ trade, iAmBuyer }: { trade: Trade; iAmBuyer: boolean }) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const t = useT();
  const safely = useSafely();
  const withdraw = iAmBuyer && trade.status === "requested";

  const close = () => {
    setOpen(false);
    setConfirming(false);
    setError(null);
  };

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-label={t.trade.menu}
        aria-expanded={open}
        className="flex h-10 w-10 items-center justify-center rounded-full text-xl leading-none text-zinc-600 hover:bg-zinc-200 dark:text-zinc-300 dark:hover:bg-zinc-800"
      >
        <span aria-hidden>⋯</span>
      </button>
      {open && (
        <>
          {/* メニューの外を押したら閉じる */}
          <button type="button" aria-hidden tabIndex={-1} onClick={close} className="fixed inset-0 z-20 cursor-default" />
          <div className="absolute right-0 top-full z-30 mt-1 w-64 rounded-xl bg-surface p-2 text-sm shadow-lg ring-1 ring-zinc-200 dark:ring-zinc-800">
            {confirming ? (
              <div className="p-2">
                <p>{withdraw ? t.trade.withdrawConfirm : t.trade.cancelConfirm}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    disabled={pending}
                    onClick={() =>
                      start(async () => {
                        setError(null);
                        const r = await safely(() => cancelTrade(trade.id));
                        if (r?.error) setError(r.error);
                        else close();
                      })
                    }
                    className="h-9 flex-1 rounded-lg bg-red-700 font-bold text-white disabled:opacity-50"
                  >
                    {t.trade.cancelDo}
                  </button>
                  <button onClick={() => setConfirming(false)} className="h-9 flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700">
                    {t.common.cancel}
                  </button>
                </div>
                {error && <p className="mt-2 text-red-700 dark:text-red-400">{error}</p>}
              </div>
            ) : (
              <button
                onClick={() => setConfirming(true)}
                className="w-full rounded-lg px-3 py-2.5 text-left text-red-700 hover:bg-zinc-100 dark:text-red-400 dark:hover:bg-zinc-800"
              >
                {withdraw ? t.trade.withdraw : t.trade.cancel}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
