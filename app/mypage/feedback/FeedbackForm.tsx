"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { sendFeedback, type FeedbackState } from "./actions";
import { useT } from "@/components/LangProvider";

const field = "mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 text-base font-normal dark:border-zinc-700 dark:bg-zinc-900";
const label = "block text-sm font-semibold";
const hint = "mt-1.5 block text-xs font-normal text-zinc-500";
const MAX = 1000;

export default function FeedbackForm() {
  const t = useT();
  const f = t.feedback;
  const [state, action, pending] = useActionState<FeedbackState, FormData>(sendFeedback, {});
  const [text, setText] = useState("");
  const [again, setAgain] = useState(0); // 「もう1件送る」を押した回数（押すとフォームを新しくする）
  const [shownSent, setShownSent] = useState<FeedbackState | null>(null);
  const ua = useRef<HTMLInputElement>(null);

  // 機種とブラウザの種類は、ブラウザの中でしか分からないので、開いたあとに入れる
  useEffect(() => {
    if (ua.current) ua.current.value = navigator.userAgent;
  }, [again]);

  if (state.sent && shownSent !== state) {
    return (
      <div className="mt-6 rounded-xl border border-brand-200 bg-brand-50 p-5 dark:border-brand-900 dark:bg-brand-950/40" role="status">
        <p className="font-bold text-brand-900 dark:text-brand-200">{f.thanks}</p>
        <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">{f.thanksBody}</p>
        <button
          type="button"
          onClick={() => {
            setShownSent(state);
            setText("");
            setAgain((n) => n + 1);
          }}
          className="mt-4 h-10 rounded-full border border-zinc-300 px-4 text-sm font-semibold dark:border-zinc-700"
        >
          {f.again}
        </button>
      </div>
    );
  }

  return (
    <form key={again} action={action} className="mt-6 space-y-6">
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
        <span className="mt-1.5 flex gap-3 text-xs font-normal text-zinc-500">
          <span className="flex-1">{f.bodyHint}</span>
          <span className="tabular-nums">
            {[...text].length}/{MAX}
          </span>
        </span>
      </label>

      <p className={hint}>{f.privacy}</p>

      {state.error && (
        <p role="alert" className="rounded-lg bg-red-100 px-4 py-2.5 text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
          {state.error}
        </p>
      )}

      <button
        disabled={pending || !text.trim()}
        className="h-12 w-full rounded-lg bg-brand-700 text-base font-bold text-white disabled:opacity-60 dark:bg-brand-500 dark:text-zinc-950"
      >
        {pending ? f.sending : f.submit}
      </button>
    </form>
  );
}
