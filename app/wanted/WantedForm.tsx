"use client";

import { useActionState, useEffect, useRef } from "react";
import { createWanted, type WantedState } from "./actions";
import { useT } from "@/components/LangProvider";

const input = "field mt-1.5 h-12 w-full rounded-xl px-3.5 text-base font-normal";

// 「探しています」を書く欄。授業名か教科書名のどちらかがあれば書ける
export default function WantedForm({ course, title }: { course?: string; title?: string }) {
  const t = useT();
  const [state, action, pending] = useActionState<WantedState, FormData>(createWanted, {});
  const form = useRef<HTMLFormElement>(null);

  // 書けたら、欄を空にする
  useEffect(() => {
    if (state.posted) form.current?.reset();
  }, [state]);

  return (
    <form ref={form} action={action} className="rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-zinc-200 dark:ring-zinc-800">
      <p className="text-[15px] font-bold">{t.wanted.write}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-bold">
          {t.wanted.course}
          <input name="course" maxLength={60} defaultValue={course} className={input} placeholder={t.wanted.coursePh} />
        </label>
        <label className="block text-sm font-bold">
          {t.wanted.bookTitle}
          <input name="title" maxLength={100} defaultValue={title} className={input} placeholder={t.wanted.bookTitlePh} />
        </label>
      </div>
      <p className="mt-1.5 text-xs text-zinc-500">{t.wanted.eitherHint}</p>
      <label className="mt-4 block text-sm font-bold">
        {t.wanted.note}
        <input name="note" maxLength={200} className={input} placeholder={t.wanted.notePh} />
      </label>
      <button
        disabled={pending}
        className="mt-5 h-12 w-full rounded-xl bg-brand-700 text-[15px] font-bold text-white transition hover:bg-brand-800 active:scale-[0.99] disabled:opacity-50 dark:bg-brand-400 dark:text-brand-950 dark:hover:bg-brand-300"
      >
        {pending ? t.wanted.pending : t.wanted.submit}
      </button>
      {state.error && <p className="mt-2 text-sm text-red-700 dark:text-red-400">{state.error}</p>}
      {state.posted && <p className="mt-2 text-sm font-bold text-brand-700 dark:text-brand-300">{t.wanted.posted}</p>}
    </form>
  );
}
