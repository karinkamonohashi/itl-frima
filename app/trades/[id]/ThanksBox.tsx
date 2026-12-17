"use client";

import { useState, useTransition } from "react";
import { sendThanks } from "../actions";

const CHOICES = [
  { amount: 150, label: "ジュース代", sub: "¥150" },
  { amount: 500, label: "お昼代", sub: "¥500" },
];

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
          <p className="text-sm font-bold">🙏 「ありがとう」が届きました</p>
        ) : (
          <>
            <p className="text-sm font-bold">🎁 お礼（¥{sent.toLocaleString("ja-JP")}）を PayPay で送ってくれるそうです</p>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              会っているときは「受け取る」の QR コードを見せてね。あとから届くときは、チャットのリンクから受け取れます。
            </p>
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
          <p className="text-sm font-bold">🙏 ありがとうを伝えました</p>
        ) : (
          <>
            <p className="text-sm font-bold">🎁 お礼（¥{sent.toLocaleString("ja-JP")}）を伝えました。PayPay で送ろう</p>
            <ul className="mt-2 space-y-1 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
              <li>・<strong>会っているとき</strong>：相手の「受け取る」の QR コードを読み取って送る</li>
              <li>
                ・<strong>あとから送るとき</strong>：PayPay の「送る」で<strong>リンクを作って</strong>、下のチャットに貼る（ID
                を教え合わなくてOK）
              </li>
            </ul>
          </>
        )}
      </div>
    );
  }

  // 受け取る人：まだ
  return (
    <div className={box}>
      <p className="text-sm font-bold">🎁 お礼を送る（任意）</p>
      <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
        無料でゆずってもらった本です。送らなくても大丈夫。気持ちを伝えたいときだけ、どうぞ。押すとチャットにひとこと入ります。
      </p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {CHOICES.map((c) => (
          <button
            key={c.amount}
            disabled={pending}
            onClick={() => send(c.amount)}
            className="rounded-xl bg-surface px-2 py-2 text-sm ring-1 ring-rose-200 disabled:opacity-50 dark:ring-rose-900"
          >
            <span className="block font-bold">{c.label}</span>
            <span className="block text-xs text-zinc-500">{c.sub}</span>
          </button>
        ))}
        <button
          disabled={pending}
          onClick={() => setCustom((v) => !v)}
          aria-expanded={custom}
          className="rounded-xl bg-surface px-2 py-2 text-sm ring-1 ring-rose-200 disabled:opacity-50 dark:ring-rose-900"
        >
          <span className="block font-bold">金額を入力</span>
          <span className="block text-xs text-zinc-500">〜¥5,000</span>
        </button>
      </div>
      {custom && (
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            send(Number(value));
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
            送る
          </button>
        </form>
      )}
      <button
        disabled={pending}
        onClick={() => send(0)}
        className="mt-3 w-full rounded-full border border-zinc-300 py-2 text-sm disabled:opacity-50 dark:border-zinc-700"
      >
        🙏 ありがとうだけ伝える
      </button>
      {error && <p className="mt-2 text-xs text-red-700 dark:text-red-400">{error}</p>}
    </div>
  );
}
