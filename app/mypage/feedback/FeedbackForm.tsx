"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { sendFeedback, type FeedbackState } from "./actions";
import { useT } from "@/components/LangProvider";

const field = "field mt-2 w-full rounded-xl px-3.5 text-base font-normal";
const label = "block text-sm font-bold";
const MAX = 1000;

export default function FeedbackForm() {
  const t = useT();
  const f = t.feedback;
  const [state, action, pending] = useActionState<FeedbackState, FormData>(sendFeedback, {});
  const [text, setText] = useState("");
  const ua = useRef<HTMLInputElement>(null);

  // 機種とブラウザの種類は、ブラウザの中でしか分からないので、開いたあとに入れる
  useEffect(() => {
    if (ua.current) ua.current.value = navigator.userAgent;
  }, []);

  if (state.sent) {
    return (
      <div className="mt-6 rounded-xl border border-brand-200 bg-brand-50 p-5 dark:border-brand-900 dark:bg-brand-950/40" role="status">
        <p className="font-bold text-brand-900 dark:text-brand-200">{f.thanks}</p>
      </div>
    );
  }

  return (
    <form action={action} className="mt-6 space-y-6">
      <input ref={ua} type="hidden" name="ua" />
      <fieldset>
        <legend className={label}>{f.kind}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {(["bug", "idea", "other"] as const).map((k, i) => (
            <label
              key={k}
              className="flex h-10 cursor-pointer items-center rounded-full border border-zinc-300 px-4 text-sm has-[:checked]:border-brand-700 has-[:checked]:bg-brand-50 has-[:checked]:font-semibold has-[:checked]:text-brand-900 dark:border-zinc-700 dark:has-[:checked]:border-brand-400 dark:has-[:checked]:bg-brand-950/50 dark:has-[:checked]:text-brand-100"
            >
              <input type="radio" name="kind" value={k} defaultChecked={i === 0} className="sr-only" />
              {f.kinds[k]}
            </label>
          ))}
        </div>
      </fieldset>

      <label className={label}>
        {f.body}
        <textarea
          name="body"
          required
          rows={6}
          maxLength={MAX}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={f.bodyPh}
          className={`${field} resize-y py-2`}
        />
      </label>

      {state.error && (
        <p role="alert" className="rounded-xl bg-red-100 px-4 py-3 text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
          {state.error}
        </p>
      )}

      <button
        disabled={pending || !text.trim()}
        className="h-12 w-full rounded-xl bg-brand-700 text-[15px] font-bold text-white transition hover:bg-brand-800 active:scale-[0.99] disabled:opacity-60 dark:bg-brand-400 dark:text-brand-950 dark:hover:bg-brand-300"
      >
        {pending ? f.sending : f.submit}
      </button>
    </form>
  );
}
