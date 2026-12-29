"use client";

import { useActionState, useState } from "react";
import DemoPhotoPicker from "@/components/DemoPhotoPicker";
import PhotoPicker from "@/components/PhotoPicker";
import type { SellState } from "./actions";
import { useT } from "@/components/LangProvider";
import { isDemo } from "@/lib/demo";

// lib/listings.ts はサーバー用のコードを含むので、選択肢はここに書く（中身は同じにしておく）
const CATEGORIES = ["情報技術", "法・政策", "国際・社会", "英語・語学", "数理・教養", "その他"];
const CONDITIONS = ["新品同様", "書き込み少し", "書き込み多め"];
const PRICE_MODES = ["fixed", "free"] as const;
const BOOK_ROLES = ["", "required", "reference"] as const;
const PAY_METHODS = ["paypay", "any", "cash"] as const;
const field = "h-12 w-full rounded-lg border border-zinc-300 bg-white px-3 text-base font-normal dark:border-zinc-700 dark:bg-zinc-900";
const input = `mt-2 ${field}`;
const label = "block text-sm font-semibold";
const hint = "mt-1.5 block text-xs font-normal text-zinc-500";
const pill =
  "flex h-9 items-center gap-2 rounded-full border border-zinc-300 px-4 text-sm font-normal has-[:checked]:border-brand-700 has-[:checked]:bg-brand-50 dark:border-zinc-700 dark:has-[:checked]:bg-brand-950";

// メルカリの出品画面のように、項目をまとまりごとに区切る
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="pt-8 first:pt-4">
      <h2 className="border-b border-zinc-200 pb-2 text-sm font-semibold text-zinc-500 dark:border-zinc-800">{title}</h2>
      <div className="mt-5 space-y-6">{children}</div>
    </section>
  );
}

// 必須マーク
function Req() {
  const t = useT();
  return <span className="ml-1.5 rounded bg-red-600 px-1.5 py-px align-[1px] text-xs font-semibold text-white">{t.sell.required}</span>;
}

// 編集のときに最初から入れておく値
export type ListingInitial = {
  course: string | null;
  title: string;
  professor: string | null;
  book_role: string | null;
  category: string | null;
  condition: string;
  price: number;
  pay_method: string;
  description: string | null;
  photos: string[];
};

// 出品フォーム。新しく出品するときと、編集するときの両方で使う
export default function ListingForm({
  action,
  initial,
  prefill,
  editing = false,
}: {
  action: (prev: SellState, form: FormData) => Promise<SellState>;
  initial?: ListingInitial;
  // 「探しています」から来たときに、最初から入れておく授業名・教科書名
  prefill?: { course?: string; title?: string };
  editing?: boolean;
}) {
  const t = useT();
  const submitLabel = editing ? t.sell.editSubmit : t.sell.submit;
  const pendingLabel = editing ? t.sell.editPending : t.sell.pending;
  const [state, formAction, pending] = useActionState<SellState, FormData>(action, {});
  const [mode, setMode] = useState<"fixed" | "free">(initial && initial.price === 0 ? "free" : "fixed");
  const [uploading, setUploading] = useState(false);

  return (
    <form action={formAction} className="mt-2">
      <Section title={t.sell.secPhotos}>
        {isDemo ? <DemoPhotoPicker initial={initial?.photos} /> : <PhotoPicker onBusyChange={setUploading} initial={initial?.photos} />}
      </Section>

      {/* みんな授業名で探すので、授業名がいちばん上 */}
      <Section title={t.sell.secBook}>
        <label className={label}>
          <span>{t.sell.course}<Req /></span>
          <input name="course" required maxLength={60} defaultValue={initial?.course ?? prefill?.course ?? ""} className={input} placeholder={t.sell.coursePh} />
        </label>
        <label className={label}>
          <span>{t.sell.bookTitle}<Req /></span>
          <input name="title" required maxLength={100} defaultValue={initial?.title ?? prefill?.title ?? ""} className={input} placeholder={t.sell.bookTitlePh} />
          <span className={hint}>{t.sell.bookTitleHint}</span>
        </label>
        <label className={label}>
          {t.sell.professor}
          <input name="professor" maxLength={40} defaultValue={initial?.professor ?? ""} className={input} placeholder={t.sell.professorPh} />
        </label>
        <fieldset>
          <legend className={label}>{t.sell.bookRole}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {BOOK_ROLES.map((r) => (
              <label key={r} className={pill}>
                <input type="radio" name="book_role" value={r} defaultChecked={r === (initial?.book_role ?? "")} className="accent-brand-700" />
                {r ? t.labels.bookRole[r] : t.sell.bookRoleUnknown}
              </label>
            ))}
          </div>
        </fieldset>
      </Section>

      <Section title={t.sell.secDetail}>
        <label className={label}>
          {t.sell.category}
          <select name="category" className={input} defaultValue={initial?.category ?? ""}>
            <option value="">{t.sell.categoryNone}</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{t.labels.categories[c] ?? c}</option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend className={label}>
            {t.sell.condition}<Req />
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {CONDITIONS.map((c, i) => (
              <label key={c} className={pill}>
                <input type="radio" name="condition" value={c} defaultChecked={initial ? c === initial.condition : i === 1} className="accent-brand-700" />
                {t.labels.conditions[c] ?? c}
              </label>
            ))}
          </div>
        </fieldset>
        <label className={label}>
          {t.sell.description}
          <textarea name="description" rows={5} maxLength={1000} defaultValue={initial?.description ?? ""} className="mt-2 w-full rounded-lg border border-zinc-300 bg-white p-3 text-base font-normal dark:border-zinc-700 dark:bg-zinc-900" placeholder={t.sell.descriptionPh} />
          <span className={hint}>{t.sell.banned}</span>
        </label>
      </Section>

      <Section title={t.sell.secPrice}>
        <fieldset>
          <legend className={label}>
            {t.sell.priceMode}<Req />
          </legend>
          <input type="hidden" name="mode" value={mode} />
          <div className="mt-2 grid grid-cols-2 gap-2">
            {PRICE_MODES.map((m) => (
              <button
                type="button"
                key={m}
                onClick={() => setMode(m)}
                aria-pressed={mode === m}
                className={`rounded-lg border px-3 py-2.5 text-left text-sm ${
                  mode === m
                    ? "border-brand-700 bg-brand-50 dark:border-brand-400 dark:bg-brand-950"
                    : "border-zinc-300 dark:border-zinc-700"
                }`}
              >
                <span className="block font-semibold">{m === "fixed" ? t.sell.modeFixed : t.sell.modeFree}</span>
                <span className="mt-0.5 block text-xs text-zinc-500">{m === "fixed" ? t.sell.modeFixedNote : t.sell.modeFreeNote}</span>
              </button>
            ))}
          </div>

          {mode === "fixed" && (
            <label className={`${label} mt-5`}>
              {t.sell.price}
              <div className="mt-2 flex items-center gap-2">
                <span className="text-zinc-500">¥</span>
                <input name="price" type="number" min={1} max={100000} step={1} required defaultValue={initial && initial.price > 0 ? initial.price : undefined} className={`${field} text-right`} placeholder="500" />
              </div>
            </label>
          )}
          {mode === "free" && (
            <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2.5 text-xs text-zinc-700 dark:bg-rose-950/40 dark:text-zinc-300">
              {t.sell.freeNote}
            </p>
          )}
        </fieldset>

        {mode !== "free" && (
          <fieldset>
            <legend className={label}>{t.sell.payMethod}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {PAY_METHODS.map((m) => (
                <label key={m} className={pill}>
                  <input type="radio" name="pay_method" value={m} defaultChecked={m === (initial?.pay_method ?? "paypay")} className="accent-brand-700" />
                  {t.labels.payMethodShort[m]}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <p className="rounded-lg bg-zinc-100 px-3 py-2.5 text-xs text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
          {t.sell.meetNote}
        </p>
      </Section>

      <div className="mt-8 space-y-3">
        {state.error && (
          <p role="alert" className="rounded-lg bg-red-100 px-4 py-2.5 text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
            {state.error}
          </p>
        )}
        <button disabled={pending || uploading} className="h-11 w-full rounded-lg bg-brand-700 text-sm font-semibold text-white disabled:opacity-50 dark:bg-brand-500 dark:text-zinc-950">
          {pending ? pendingLabel : uploading ? t.sell.uploading : submitLabel}
        </button>
      </div>
    </form>
  );
}
