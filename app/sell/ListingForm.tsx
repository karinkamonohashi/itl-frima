"use client";

import { useActionState, useState } from "react";
import PhotoPicker from "@/components/PhotoPicker";
import type { SellState } from "./actions";

// lib/listings.ts はサーバー用のコードを含むので、選択肢はここに書く（中身は同じにしておく）
const CATEGORIES = ["情報技術", "法・政策", "国際・社会", "英語・語学", "数理・教養"];
const CONDITIONS = ["新品同様", "書き込み少し", "書き込み多め"];
const PRICE_MODES = [
  { value: "fixed", label: "価格を設定", note: "価格を決めて出品します" },
  { value: "free", label: "無料", note: "0円で譲ります" },
] as const;
const BOOK_ROLES = [
  { value: "", label: "不明" },
  { value: "required", label: "指定教科書" },
  { value: "reference", label: "参考図書" },
] as const;
const PAY_METHODS = [
  { value: "paypay", label: "PayPay" },
  { value: "any", label: "どちらでも可" },
  { value: "cash", label: "現金" },
] as const;
const input = "mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base font-normal dark:border-zinc-700 dark:bg-zinc-900";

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
  submitLabel,
  pendingLabel,
}: {
  action: (prev: SellState, form: FormData) => Promise<SellState>;
  initial?: ListingInitial;
  submitLabel: string;
  pendingLabel: string;
}) {
  const [state, formAction, pending] = useActionState<SellState, FormData>(action, {});
  const [mode, setMode] = useState<"fixed" | "free">(initial && initial.price === 0 ? "free" : "fixed");
  const [uploading, setUploading] = useState(false);

  return (
      <form action={formAction} className="mt-4 space-y-5">
        <div>
          <p className="mb-2 text-sm font-bold">写真</p>
          <PhotoPicker onBusyChange={setUploading} initial={initial?.photos} />
        </div>

        {/* みんな授業名で探すので、授業名がいちばん上 */}
        <label className="block text-sm font-bold">
          授業名 <span className="text-red-600">*</span>
          <input name="course" required maxLength={60} defaultValue={initial?.course ?? ""} className={input} placeholder="例：統計学入門" />
        </label>
        <label className="block text-sm font-bold">
          教科書名 <span className="text-red-600">*</span>
          <input name="title" required maxLength={100} defaultValue={initial?.title ?? ""} className={input} placeholder="例：ゼロから始める統計入門" />
          <span className="mt-1 block text-xs font-normal text-zinc-500">シラバスの『 』内の書名をそのまま貼り付けられます</span>
        </label>
        <label className="block text-sm font-bold">
          先生名
          <input name="professor" maxLength={40} defaultValue={initial?.professor ?? ""} className={input} placeholder="例：佐藤先生" />
        </label>

        <fieldset>
          <legend className="text-sm font-bold">シラバス上の扱い</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {BOOK_ROLES.map((r) => (
              <label key={r.value} className="flex items-center gap-2 rounded-full border border-zinc-300 px-3 py-1.5 text-sm has-[:checked]:border-brand-700 has-[:checked]:bg-brand-50 dark:border-zinc-700 dark:has-[:checked]:bg-brand-950">
                <input type="radio" name="book_role" value={r.value} defaultChecked={r.value === (initial?.book_role ?? "")} className="accent-brand-700" />
                {r.label}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block text-sm font-bold">
          分野
          <select name="category" className={input} defaultValue={initial?.category ?? ""}>
            <option value="">選択しない</option>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>

        <fieldset>
          <legend className="text-sm font-bold">
            状態 <span className="text-red-600">*</span>
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {CONDITIONS.map((c, i) => (
              <label key={c} className="flex items-center gap-2 rounded-full border border-zinc-300 px-3 py-1.5 text-sm has-[:checked]:border-brand-700 has-[:checked]:bg-brand-50 dark:border-zinc-700 dark:has-[:checked]:bg-brand-950">
                <input type="radio" name="condition" value={c} defaultChecked={initial ? c === initial.condition : i === 1} className="accent-brand-700" />
                {c}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-bold">
            価格の設定 <span className="text-red-600">*</span>
          </legend>
          <input type="hidden" name="mode" value={mode} />
          <div className="mt-2 grid grid-cols-2 gap-2">
            {PRICE_MODES.map((m) => (
              <button
                type="button"
                key={m.value}
                onClick={() => setMode(m.value)}
                aria-pressed={mode === m.value}
                className={`rounded-xl border px-2 py-2 text-left text-sm ${
                  mode === m.value
                    ? "border-brand-700 bg-brand-50 dark:border-brand-400 dark:bg-brand-950"
                    : "border-zinc-300 dark:border-zinc-700"
                }`}
              >
                <span className="block font-bold">{m.label}</span>
                <span className="mt-0.5 block text-xs leading-snug text-zinc-500">{m.note}</span>
              </button>
            ))}
          </div>

          {mode === "fixed" && (
            <label className="mt-3 block text-sm font-bold">
              価格
              <div className="mt-1 flex items-center gap-2">
                <span>¥</span>
                <input name="price" type="number" min={10} max={100000} step={10} required defaultValue={initial && initial.price > 0 ? initial.price : undefined} className={`${input} mt-0`} placeholder="500" />
              </div>
            </label>
          )}
          {mode === "free" && (
            <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs leading-relaxed text-zinc-700 dark:bg-rose-950/40 dark:text-zinc-300">
              🎁 無料で出品すると、受け取った方から<strong>お礼（ジュース代など）</strong>が PayPay で届くことがあります。相手の任意です。
            </p>
          )}
        </fieldset>

        {mode !== "free" && (
          <fieldset>
            <legend className="text-sm font-bold">支払い方法</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {PAY_METHODS.map((m) => (
                <label
                  key={m.value}
                  className="flex items-center gap-2 rounded-full border border-zinc-300 px-3 py-1.5 text-sm has-[:checked]:border-brand-700 has-[:checked]:bg-brand-50 dark:border-zinc-700 dark:has-[:checked]:bg-brand-950"
                >
                  <input type="radio" name="pay_method" value={m.value} defaultChecked={m.value === (initial?.pay_method ?? "paypay")} className="accent-brand-700" />
                  {m.label}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <p className="rounded-lg bg-surface px-3 py-2 text-xs text-zinc-600 ring-1 ring-zinc-200 dark:text-zinc-400 dark:ring-zinc-800">
          📍 受け渡しの日時と場所は、取引が成立してからチャットで決めます（1階の地図で場所を送れます）。
        </p>

        <label className="block text-sm font-bold">
          商品の説明
          <textarea name="description" rows={4} maxLength={1000} defaultValue={initial?.description ?? ""} className={input} placeholder="書き込みの量、付属品の有無など" />
        </label>

        <p className="text-xs text-zinc-500">※ コピー本・PDF・過去問の解答は出品できません。</p>

        {state.error && (
          <p role="alert" className="rounded-lg bg-red-100 px-4 py-2 text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
            {state.error}
          </p>
        )}

        <button disabled={pending || uploading} className="h-11 w-full rounded-lg bg-brand-700 text-sm font-semibold text-white disabled:opacity-50 dark:bg-brand-500 dark:text-zinc-950">
          {pending ? pendingLabel : uploading ? "写真をアップロード中…" : submitLabel}
        </button>
      </form>
  );
}
