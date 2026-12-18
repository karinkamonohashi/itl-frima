"use client";

import PayPayHint from "@/components/PayPayHint";
import { useState, useTransition } from "react";
import { sendThanks } from "../actions";
import { useT } from "@/components/LangProvider";
import type { Dict } from "@/lib/i18n";

const CHOICES = [
  { amount: 150, key: "juice" },
  { amount: 500, key: "lunch" },
] as const;

const yen = (n: number) => `¥${n.toLocaleString("ja-JP")}`;

// チャットに入るひとこと（DB の send_thanks が入れる文と同じ。英語の画面では英語で見せる）
function chatText(t: Dict, amount: number) {
  if (amount === 0) return t.thanks.msgOnly;
  const label = amount === 150 ? t.thanks.juice : amount === 500 ? t.thanks.lunch : t.thanks.generic;
  return t.thanks.msgPay(label, amount);
}

// 無料の本の取引で出す「お礼」の欄。
// 受け取る人：送るかどうかを選べる（送らなくても大丈夫）
// ゆずる人：お礼が届いたときだけ知らせる（お礼を求めるボタンはない）
export default function ThanksBox({
  tradeId,
  iAmBuyer,
  sent,
}: {
  tradeId: string;
  iAmBuyer: boolean;
  sent: number | null;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [custom, setCustom] = useState(false);
  const [value, setValue] = useState("");
  // うっかり押しても送られないように、選んだあとに確認する（送ると取り消せないため）
  const [confirming, setConfirming] = useState<number | null>(null);
  const t = useT();

  const send = (amount: number) =>
    start(async () => {
      setError(null);
      const r = await sendThanks(tradeId, amount);
      if (r?.error) setError(r.error);
    });

  const box = "mt-4 rounded-xl border border-rose-200 bg-rose-50/60 p-4 dark:border-rose-900/60 dark:bg-rose-950/30";

  // ゆずる人の画面
  if (!iAmBuyer) {
    if (sent === null) return null; // 何も来ていなければ何も出さない
    return (
      <div className={box}>
        {sent === 0 ? (
          <p className="text-sm font-bold">{t.thanks.gotThanks}</p>
        ) : (
          <>
            <p className="text-sm font-bold">{t.thanks.gotPay(sent)}</p>
            <PayPayHint side="receive" className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              {t.thanks.receiveHint}
            </PayPayHint>
          </>
        )}
      </div>
    );
  }

  // 受け取る人：もう送ったあと
  if (sent !== null) {
    return (
      <div className={box}>
        {sent === 0 ? (
          <p className="text-sm font-bold">{t.thanks.sentThanks}</p>
        ) : (
          <>
            <p className="text-sm font-bold">{t.thanks.sentPay(sent)}</p>
            <PayPayHint side="send" className="mt-1 text-xs text-zinc-700 dark:text-zinc-300">
              {t.thanks.payHint}
            </PayPayHint>
          </>
        )}
      </div>
    );
  }

  // 受け取る人：選んだあとの確認
  if (confirming !== null) {
    return (
      <div className={box}>
        <p className="text-sm font-bold">
          {confirming === 0 ? t.thanks.confirmMsg : t.thanks.confirmPay(confirming)}
        </p>
        <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">{t.thanks.willPost}</p>
        <p className="mt-1 rounded-lg bg-surface px-3 py-2 text-sm ring-1 ring-zinc-200 dark:ring-zinc-800">{chatText(t, confirming)}</p>
        <p className="mt-2 text-xs text-zinc-500">{t.thanks.noUndo}</p>
        <div className="mt-3 flex gap-2">
          <button
            disabled={pending}
            onClick={() => setConfirming(null)}
            className="h-11 flex-1 rounded-lg border border-zinc-300 text-sm disabled:opacity-50 dark:border-zinc-700"
          >
            {t.common.cancel}
          </button>
          <button
            disabled={pending}
            onClick={() => send(confirming)}
            className="h-11 flex-1 rounded-lg bg-rose-500 text-sm font-semibold text-white disabled:opacity-50"
          >
            {pending ? t.common.sending : t.common.sendIt}
          </button>
        </div>
        {error && <p className="mt-2 text-xs text-red-700 dark:text-red-400">{error}</p>}
      </div>
    );
  }

  // 受け取る人：まだ
  return (
    <div className={box}>
      <p className="text-sm font-bold">{t.thanks.title}</p>
      <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
        {t.thanks.lead}
      </p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {CHOICES.map((c) => (
          <button
            key={c.amount}
            disabled={pending}
            onClick={() => setConfirming(c.amount)}
            className="rounded-xl bg-surface px-2 py-2 text-sm ring-1 ring-rose-200 disabled:opacity-50 dark:ring-rose-900"
          >
            <span className="block font-bold">{t.thanks.choice[c.key]}</span>
            <span className="block text-xs text-zinc-500">{yen(c.amount)}</span>
          </button>
        ))}
        <button
          disabled={pending}
          onClick={() => setCustom((v) => !v)}
          aria-expanded={custom}
          className="rounded-xl bg-surface px-2 py-2 text-sm ring-1 ring-rose-200 disabled:opacity-50 dark:ring-rose-900"
        >
          <span className="block font-bold">{t.thanks.custom}</span>
          <span className="block text-xs text-zinc-500">〜¥5,000</span>
        </button>
      </div>
      {custom && (
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setConfirming(Number(value));
          }}
        >
          <span className="self-center">¥</span>
          <input
            type="number"
            min={10}
            max={5000}
            step={10}
            required
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base dark:border-zinc-700 dark:bg-zinc-900"
            placeholder="300"
          />
          <button disabled={pending} className="rounded-full bg-rose-500 px-4 text-sm font-bold text-white disabled:opacity-50">
            {t.thanks.next}
          </button>
        </form>
      )}
      <button
        disabled={pending}
        onClick={() => setConfirming(0)}
        className="mt-3 h-10 w-full rounded-lg border border-zinc-300 text-sm disabled:opacity-50 dark:border-zinc-700"
      >
        {t.thanks.onlyMsg}
      </button>
      {error && <p className="mt-2 text-xs text-red-700 dark:text-red-400">{error}</p>}
    </div>
  );
}
