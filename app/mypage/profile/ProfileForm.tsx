"use client";

import { useActionState } from "react";
import { useSafely } from "@/lib/use-safely";
import { saveProfile, type ProfileState } from "./actions";
import { useT } from "@/components/LangProvider";
import { label as labelOf } from "@/lib/i18n";
import { isDemo } from "@/lib/demo";
import { keepOnError } from "@/lib/keep-on-error";

// lib/listings.ts はサーバー用のコードを含むので、選択肢はここに書く（中身は同じにしておく）
const GRADES = ["1年", "2年", "3年", "4年", "その他"];
const field = "mt-2 h-12 w-full rounded-lg border border-zinc-300 bg-white px-3 text-base font-normal dark:border-zinc-700 dark:bg-zinc-900";
const label = "block text-sm font-semibold";
const hint = "mt-1.5 block text-xs font-normal text-zinc-500";

export default function ProfileForm({ nickname, grade, emailNotify }: { nickname: string; grade: string; emailNotify: boolean }) {
  const t = useT();
  const safely = useSafely();
  const [state, action, pending] = useActionState<ProfileState, FormData>((prev, form) => safely(() => saveProfile(prev, form)), {});

  return (
    <form action={action} onReset={(e) => keepOnError(e, state.error)} className="mt-6 space-y-6">
      <label className={label}>
        {t.profile.nickname}
        <input
          name="nickname"
          required
          maxLength={20}
          defaultValue={nickname}
          placeholder={t.profile.nicknamePh}
          autoComplete="nickname"
          className={field}
        />
        <span className={hint}>{t.profile.nicknameHint}</span>
      </label>

      <label className={label}>
        {t.profile.grade}
        <select name="grade" defaultValue={grade} className={field}>
          <option value="">{t.profile.gradeNone}</option>
          {GRADES.map((g) => (
            <option key={g} value={g}>
              {labelOf(t.labels.grades, g)}
            </option>
          ))}
        </select>
        <span className={hint}>{t.profile.gradeHint}</span>
      </label>

      {/* お知らせメール：新しいチャットやコメントが来たら、大学のメールに届く（デモ版のゲストにはメールがないので出さない） */}
      {!isDemo && (
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            name="email_notify"
            defaultChecked={emailNotify}
            className="mt-0.5 h-5 w-5 shrink-0 accent-brand-700 dark:accent-brand-400"
          />
          <span className="text-sm font-semibold">
            {t.profile.emailNotify}
            <span className={hint}>{t.profile.emailNotifyHint}</span>
            <span className={hint}>{t.profile.emailSpam}</span>
          </span>
        </label>
      )}

      {state.error && (
        <p role="alert" className="rounded-lg bg-red-100 px-4 py-2.5 text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
          {state.error}
        </p>
      )}

      <button
        disabled={pending}
        className="h-12 w-full rounded-lg bg-brand-700 text-base font-bold text-white disabled:opacity-60 dark:bg-brand-500 dark:text-zinc-950"
      >
        {pending ? t.profile.saving : t.profile.save}
      </button>
    </form>
  );
}
