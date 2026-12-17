"use client";

import { useState, type ReactNode } from "react";

// PayPay の送金リンクの作り方／受け取り方。説明文の横の「やり方」を押すと開く。
// アプリの表示は PayPay 側の更新で変わることがあるので、言い回しはゆるめにしてある。
const STEPS = {
  send: [
    "PayPay アプリのホームで「送る」をタップ",
    "送る相手を選ぶ画面で「リンクを作成」を選ぶ",
    "金額を入れて、リンクを作る",
    "できたリンクを「コピー」して、このページのチャットに貼る",
  ],
  receive: [
    "チャットに届いたリンクをタップ",
    "PayPay アプリが開くので「受け取る」をタップ",
    "リンクには有効期限があります。届いたら早めに受け取ってください",
  ],
} as const;

type Props = { side: "send" | "receive"; children: ReactNode; className?: string };

export default function PayPayHint({ side, children, className = "" }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <div className={className}>
      <p className="leading-relaxed">
        {children}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="ml-1.5 inline-flex items-center gap-0.5 rounded-full border border-zinc-300 px-2 py-0.5 align-[1px] text-[11px] font-bold text-zinc-700 dark:border-zinc-600 dark:text-zinc-200"
        >
          <span aria-hidden>{open ? "▲" : "？"}</span>やり方
        </button>
      </p>
      {open && (
        <ol className="mt-2 space-y-1.5 rounded-lg bg-white p-3 text-xs text-zinc-700 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800">
          {STEPS[side].map((s, i) => (
            <li key={s} className="flex gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-700 text-[11px] font-bold text-white">
                {i + 1}
              </span>
              <span className="pt-0.5">{s}</span>
            </li>
          ))}
          {side === "send" && (
            <li className="pt-1 text-[11px] text-zinc-500">※ 相手の PayPay ID や電話番号を知らなくても送金できます。</li>
          )}
        </ol>
      )}
    </div>
  );
}
