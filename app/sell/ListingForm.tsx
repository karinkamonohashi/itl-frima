"use client";

import { useActionState, useState } from "react";
import PhotoPicker from "@/components/PhotoPicker";
import type { SellState } from "./actions";
import { useT } from "@/components/LangProvider";

// lib/listings.ts はサーバー用のコードを含むので、選択肢はここに書く（中身は同じにしておく）
const CATEGORIES = ["情報技術", "法・政策", "国際・社会", "英語・語学", "数理・教養", "その他"];
const CONDITIONS = ["新品同様", "書き込み少し", "書き込み多め"];
const PRICE_MODES = ["fixed", "free"] as const;
const BOOK_ROLES = ["", "required", "reference"] as const;
const PAY_METHODS = ["paypay", "any", "cash"] as const;
const field = "field h-12 w-full rounded-xl px-3.5 text-base font-normal";
const input = `mt-2 ${field}`;
const label = "block text-sm font-bold";
const hint = "mt-1.5 block text-xs font-normal leading-relaxed text-zinc-500";
// 選ぶボタン（ラジオ）。選んだものは黒い枠と、うすい灰色の背景
const pill =
  "tap flex h-10 cursor-pointer items-center gap-2 rounded-full border border-zinc-300 px-4 text-sm font-normal transition has-[:checked]:border-brand-700 has-[:checked]:bg-brand-50 has-[:checked]:font-bold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 dark:border-zinc-700 dark:has-[:checked]:border-brand-400 dark:has-[:checked]:bg-zinc-800";

// メルカリの出品画面のように、項目をまとまりごとに区切る。まとまりごとに、角の丸い白い板にのせる
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="pt-6 first:pt-3">
      <h2 className="px-1 text-xs font-bold tracking-wide text-zinc-500">{title}</h2>
      <div className="mt-2 space-y-6 rounded-2xl bg-surface p-4 ring-1 ring-zinc-200 dark:ring-zinc-800">{children}</div>
    </section>
  );
}

// 必須マーク
function Req() {
  const t = useT();
  // 赤はロゴ・SOLD・ハートだけに使うので、必須の印は黒にする
  return <span className="ml-1.5 rounded bg-brand-700 px-1.5 py-px align-[1px] text-[11px] font-bold text-white dark:bg-brand-400 dark:text-brand-950">{t.sell.required}</span>;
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
        <PhotoPicker onBusyChange={setUploading} initial={initial?.photos} />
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
                <input type="radio" name="book_role" value={r} defaultChecked={r === (initial?.book_role ?? "")} className="accent-brand-700 dark:accent-brand-400" />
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
                <input type="radio" name="condition" value={c} defaultChecked={initial ? c === initial.condition : i === 1} className="accent-brand-700 dark:accent-brand-400" />
                {t.labels.conditions[c] ?? c}
              </label>
            ))}
          </div>
        </fieldset>
        <label className={label}>
          {t.sell.description}
          <textarea name="description" rows={5} maxLength={1000} defaultValue={initial?.description ?? ""} className="field mt-2 w-full rounded-xl p-3.5 text-base font-normal leading-relaxed" placeholder={t.sell.descriptionPh} />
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
                className={`rounded-xl border px-3.5 py-3 text-left text-sm transition ${
                  mode === m
                    ? "border-brand-700 bg-brand-50 ring-1 ring-brand-700 dark:border-brand-400 dark:bg-zinc-800 dark:ring-brand-400"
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
                <span className="text-lg font-bold text-zinc-600 dark:text-zinc-400">¥</span>
                <input name="price" type="number" min={1} max={100000} step={1} required defaultValue={initial && initial.price > 0 ? initial.price : undefined} className={`${field} text-right text-lg font-bold tabular-nums`} placeholder="500" />
              </div>
            </label>
          )}
          {mode === "free" && (
            <p className="mt-3 rounded-xl bg-accent-100 px-3.5 py-3 text-xs leading-relaxed text-accent-900 dark:bg-accent-900/40 dark:text-accent-100">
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
                  <input type="radio" name="pay_method" value={m} defaultChecked={m === (initial?.pay_method ?? "paypay")} className="accent-brand-700 dark:accent-brand-400" />
                  {t.labels.payMethodShort[m]}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <p className="rounded-xl bg-zinc-100 px-3.5 py-3 text-xs leading-relaxed text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
          {t.sell.meetNote}
        </p>
      </Section>

      <div className="mt-6 space-y-3">
        {state.error && (
          <p role="alert" className="rounded-xl bg-red-100 px-4 py-3 text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
            {state.error}
          </p>
        )}
        <button disabled={pending || uploading} className="h-12 w-full rounded-xl bg-brand-700 text-[15px] font-bold text-white transition hover:bg-brand-800 active:scale-[0.99] disabled:opacity-50 dark:bg-brand-400 dark:text-brand-950 dark:hover:bg-brand-300">
          {pending ? pendingLabel : uploading ? t.sell.uploading : submitLabel}
        </button>
      </div>
    </form>
  );
}
