"use client";

import Link from "next/link";
import { useSafely } from "@/lib/use-safely";
import { useActionState, useEffect, useState } from "react";
import { useT } from "@/components/LangProvider";
import { finishWelcome, type WelcomeState } from "./actions";

const STEPS = 5; // ようこそ → 使い方 → お金のこと → ニックネーム → お知らせメール
const primary =
  "h-12 w-full rounded-lg bg-brand-700 text-base font-bold text-white disabled:opacity-60 dark:bg-brand-500 dark:text-zinc-950";
const secondary =
  "h-12 w-full rounded-lg border border-zinc-300 text-base font-semibold disabled:opacity-60 dark:border-zinc-700";

// 絵文字・見出し・説明の並び（使い方、お金のことで使う）
function List({ items }: { items: [string, string, string][] }) {
  return (
    <ul className="mt-4 space-y-3">
      {items.map(([icon, title, body]) => (
        <li key={title} className="flex gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xl dark:bg-brand-950/50" aria-hidden>
            {icon}
          </span>
          <div>
            <p className="font-bold">{title}</p>
            <p className="mt-0.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

// 初めての人向けの案内。「次へ」で1枚ずつ進む。
// 「スキップ」は最後の「お知らせメール」の画面に飛ぶ（メールを送ってよいかは必ず聞く）
export default function Welcome({ email, nickname: initialNick }: { email: string; nickname: string }) {
  const t = useT();
  const w = t.welcome;
  const [step, setStep] = useState(0);
  const [nick, setNick] = useState(initialNick);
  const safely = useSafely();
  const [state, action, pending] = useActionState<WelcomeState, FormData>((prev, form) => safely(() => finishWelcome(prev, form)), {});
  const nickLen = [...nick.trim()].length;
  const last = step === STEPS - 1;

  // 次の画面に進んだら、いちばん上から見せる（前の画面のスクロール位置のままにしない）
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem-5rem)] flex-col pt-4 md:min-h-[calc(100dvh-3.5rem)]">
      {/* 上：何枚目か と スキップ */}
      <div className="flex h-9 items-center justify-between">
        <div className="flex gap-1.5" aria-label={w.step(step + 1, STEPS)}>
          {Array.from({ length: STEPS }, (_, i) => (
            <span
              key={i}
              className={`h-2 rounded-full transition-all ${i === step ? "w-6 bg-brand-700 dark:bg-brand-400" : "w-2 bg-zinc-300 dark:bg-zinc-700"}`}
            />
          ))}
        </div>
        {!last && (
          <button type="button" onClick={() => setStep(STEPS - 1)} className="px-2 text-sm text-zinc-500">
            {w.skip}
          </button>
        )}
      </div>

      {/* まん中：中身 */}
      <div className="mt-6 flex-1">
        {step === 0 && (
          <>
            <p className="text-5xl" aria-hidden>
              📚
            </p>
            <h1 className="mt-4 text-2xl font-bold">{w.hello}</h1>
            <p className="mt-3 leading-relaxed text-zinc-700 dark:text-zinc-300">{w.helloBody}</p>
          </>
        )}
        {step === 1 && (
          <>
            <h1 className="text-xl font-bold">{w.howTitle}</h1>
            <List items={w.how} />
          </>
        )}
        {step === 2 && (
          <>
            <h1 className="text-xl font-bold">{w.safeTitle}</h1>
            <List items={w.safe} />
          </>
        )}
        {step === 3 && (
          <>
            <h1 className="text-xl font-bold">{w.nickTitle}</h1>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{w.nickBody}</p>
            <input
              value={nick}
              onChange={(e) => setNick(e.target.value)}
              maxLength={20}
              placeholder={t.profile.nicknamePh}
              aria-label={t.profile.nickname}
              autoComplete="nickname"
              className="mt-5 h-12 w-full rounded-lg border border-zinc-300 bg-white px-3 text-base dark:border-zinc-700 dark:bg-zinc-900"
            />
          </>
        )}
        {last && (
          <>
            <p className="text-5xl" aria-hidden>
              ✉️
            </p>
            <h1 className="mt-4 text-xl font-bold">{w.mailTitle}</h1>
            <p className="mt-3 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">{w.mailBody}</p>
            {email && (
              <p className="mt-4 rounded-lg bg-zinc-100 px-4 py-3 text-sm dark:bg-zinc-900">
                <span className="text-zinc-500">{w.mailTo}：</span>
                <span className="break-all font-semibold">{email}</span>
              </p>
            )}
            <p className="mt-3 text-xs text-zinc-500">{w.mailLater}</p>
            <p className="mt-1.5 text-xs text-zinc-500">{w.mailSpam}</p>
          </>
        )}
      </div>

      {/* 下：ボタン */}
      <div className="mt-8 space-y-3 pb-2">
        {state.error && (
          <p role="alert" className="rounded-lg bg-red-100 px-4 py-2.5 text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
            {state.error}
          </p>
        )}
        {last ? (
          <form action={action} className="space-y-3">
            <input type="hidden" name="nickname" value={nick} />
            <button name="email_notify" value="yes" disabled={pending} className={primary}>
              {pending ? w.saving : w.mailYes}
            </button>
            <button name="email_notify" value="no" disabled={pending} className={secondary}>
              {w.mailNo}
            </button>
            <p className="pt-1 text-center text-xs text-zinc-500">
              {w.agree}
              <Link href="/terms" target="_blank" className="ml-1 text-brand-700 underline dark:text-brand-400">
                {w.terms}
              </Link>
            </p>
          </form>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              disabled={step === 3 && (nickLen < 1 || nickLen > 20)}
              className={primary}
            >
              {w.next}
            </button>
            {step === 3 ? (
              <button
                type="button"
                onClick={() => {
                  setNick("");
                  setStep(step + 1);
                }}
                className={secondary}
              >
                {w.nickSkip}
              </button>
            ) : (
              step > 0 && (
                <button type="button" onClick={() => setStep(step - 1)} className="h-10 w-full text-sm text-zinc-500">
                  {w.back}
                </button>
              )
            )}
          </>
        )}
      </div>
    </div>
  );
}
