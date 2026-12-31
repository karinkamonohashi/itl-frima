"use client";

import { useActionState, useEffect, useRef } from "react";
import { useSafely } from "@/lib/use-safely";
import { createWanted, type WantedState } from "./actions";
import { useT } from "@/components/LangProvider";
import { isDemo } from "@/lib/demo";
import { keepOnError } from "@/lib/keep-on-error";

const input = "mt-1.5 h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-base dark:border-zinc-700 dark:bg-zinc-900";

// 「探しています」を書く欄。授業名か教科書名のどちらかがあれば書ける
export default function WantedForm({ course, title }: { course?: string; title?: string }) {
  const t = useT();
  const safely = useSafely();
  const [state, action, pending] = useActionState<WantedState, FormData>((prev, form) => safely(() => createWanted(prev, form)), {});
  const form = useRef<HTMLFormElement>(null);

  // 書けたら、欄を空にする
  useEffect(() => {
    if (state.posted) form.current?.reset();
    if (state.posted && isDemo) window.dispatchEvent(new Event("notifications-read")); // 見本の人の返事が来るので、🔔 の数を取り直す
  }, [state]);

  return (
    <form ref={form} data-guide="wanted-form" action={action} onReset={(e) => keepOnError(e, state.error)} className="rounded-xl bg-surface p-4 ring-1 ring-zinc-200 dark:ring-zinc-800">
      <p className="text-sm font-bold">{t.wanted.write}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          {t.wanted.course}
          <input name="course" maxLength={60} defaultValue={course} className={input} placeholder={t.wanted.coursePh} />
        </label>
        <label className="block text-sm">
          {t.wanted.bookTitle}
          <input name="title" maxLength={100} defaultValue={title} className={input} placeholder={t.wanted.bookTitlePh} />
        </label>
      </div>
      <p className="mt-1.5 text-xs text-zinc-500">{t.wanted.eitherHint}</p>
      <label className="mt-3 block text-sm">
        {t.wanted.note}
        <input name="note" maxLength={200} className={input} placeholder={t.wanted.notePh} />
      </label>
      <button
        disabled={pending}
        className="mt-4 h-11 w-full rounded-lg bg-brand-700 text-sm font-semibold text-white disabled:opacity-50 dark:bg-brand-500 dark:text-zinc-950"
      >
        {pending ? t.wanted.pending : t.wanted.submit}
      </button>
      {state.error && <p className="mt-2 text-sm text-red-700 dark:text-red-400">{state.error}</p>}
      {state.posted && <p data-guide="posted" className="mt-2 text-sm text-brand-700 dark:text-brand-400">{isDemo ? t.demo.wantedPosted : t.wanted.posted}</p>}
    </form>
  );
}
