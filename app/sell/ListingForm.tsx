"use client";

import { useActionState, useState } from "react";
import DemoPhotoPicker from "@/components/DemoPhotoPicker";
import PhotoPicker from "@/components/PhotoPicker";
import type { SellState } from "./actions";
import { useT } from "@/components/LangProvider";
import { isDemo } from "@/lib/demo";
import { keepOnError } from "@/lib/keep-on-error";
import { useSafely } from "@/lib/use-safely";

// lib/listings.ts はサーバー用のコードを含むので、選択肢はここに書く（中身は同じにしておく）
const CATEGORIES = ["情報技術", "法・政策", "国際・社会", "英語・語学", "数理・教養", "その他"];
const CONDITIONS = ["新品同様", "書き込み少し", "書き込み多め"];
const ITEM_CONDITIONS = ["新品同様", "使用感あり", "傷や汚れあり"];
const KINDS = ["book", "item"] as const;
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
  const safely = useSafely();
  const [state, formAction, pending] = useActionState<SellState, FormData>((prev, form) => safely(() => action(prev, form)), {});
  const [mode, setMode] = useState<"fixed" | "free">(initial && initial.price === 0 ? "free" : "fixed");
  const [uploading, setUploading] = useState(false);
  // 教科書か、ほかの物か。授業名のない出品は「ほかの物」
  const [kind, setKind] = useState<"book" | "item">(initial && !initial.course ? "item" : "book");
  const conditions = kind === "book" ? CONDITIONS : ITEM_CONDITIONS;
  const firstCondition = initial && conditions.includes(initial.condition) ? initial.condition : conditions[1];

  return (
    <form action={formAction} onReset={(e) => keepOnError(e, state.error)} className="mt-2">
      <Section title={t.sell.secPhotos}>
        {isDemo ? <DemoPhotoPicker initial={initial?.photos} /> : <PhotoPicker onBusyChange={setUploading} initial={initial?.photos} />}
      </Section>

      {/* 教科書か、ほかの物か。使わないほうの欄は隠すだけなので、切り替えても書いた文字は残る（disabled なので送られない） */}
      <section className="pt-8">
        <input type="hidden" name="kind" value={kind} />
        <div role="group" aria-label={t.sell.kind} className="flex border-b border-zinc-200 dark:border-zinc-800">
          {KINDS.map((k) => (
            <button
              type="button"
              key={k}
              onClick={() => setKind(k)}
              aria-pressed={kind === k}
              className={`-mb-px min-h-11 border-b-2 px-4 text-sm font-semibold ${
                kind === k
                  ? "border-brand-700 text-foreground dark:border-brand-400"
                  : "border-transparent text-zinc-500 hover:text-foreground dark:text-zinc-400"
              }`}
            >
              {k === "book" ? t.sell.secBook : t.sell.secItem}
            </button>
          ))}
        </div>

        <fieldset hidden={kind !== "item"} disabled={kind !== "item"} className="mt-5">
          <label className={label}>
            <span>{t.sell.itemName}<Req /></span>
            <input name="title" required maxLength={100} defaultValue={initial?.title ?? ""} className={input} placeholder={t.sell.itemNamePh} />
          </label>
        </fieldset>

        {/* みんな授業名で探すので、授業名がいちばん上 */}
        <fieldset hidden={kind !== "book"} disabled={kind !== "book"} className="mt-5 space-y-6">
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
        </fieldset>
      </section>

      <Section title={t.sell.secDetail}>
        {kind === "book" && (
          <label className={label}>
            {t.sell.category}
            <select name="category" className={input} defaultValue={initial?.category ?? ""}>
              <option value="">{t.sell.categoryNone}</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{t.labels.categories[c] ?? c}</option>
              ))}
            </select>
          </label>
        )}
        <fieldset>
          <legend className={label}>
            {t.sell.condition}<Req />
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {conditions.map((c) => (
              <label key={`${kind}-${c}`} className={pill}>
                <input type="radio" name="condition" value={c} defaultChecked={c === firstCondition} className="accent-brand-700" />
                {t.labels.conditions[c] ?? c}
              </label>
            ))}
          </div>
        </fieldset>
        <label className={label}>
          {t.sell.description}
          <textarea name="description" rows={5} maxLength={1000} defaultValue={initial?.description ?? ""} className="mt-2 w-full rounded-lg border border-zinc-300 bg-white p-3 text-base font-normal dark:border-zinc-700 dark:bg-zinc-900" placeholder={kind === "book" ? t.sell.descriptionPh : t.sell.itemDescriptionPh} />
          <span className={hint}>{kind === "book" ? t.sell.banned : t.sell.itemBanned}</span>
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
