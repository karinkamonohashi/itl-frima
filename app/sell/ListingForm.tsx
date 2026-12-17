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
  return <span className="ml-1.5 rounded bg-red-600 px-1.5 py-px align-[1px] text-xs font-semibold text-white">必須</span>;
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
    <form action={formAction} className="mt-2">
      <Section title="商品の画像">
        <PhotoPicker onBusyChange={setUploading} initial={initial?.photos} />
      </Section>

      {/* みんな授業名で探すので、授業名がいちばん上 */}
      <Section title="授業と教科書">
        <label className={label}>
          <span>授業名<Req /></span>
          <input name="course" required maxLength={60} defaultValue={initial?.course ?? ""} className={input} placeholder="例：統計学入門" />
        </label>
        <label className={label}>
          <span>教科書名<Req /></span>
          <input name="title" required maxLength={100} defaultValue={initial?.title ?? ""} className={input} placeholder="例：ゼロから始める統計入門" />
          <span className={hint}>シラバスの『 』内の書名をそのまま貼り付けられます</span>
        </label>
        <label className={label}>
          先生名
          <input name="professor" maxLength={40} defaultValue={initial?.professor ?? ""} className={input} placeholder="例：佐藤先生" />
        </label>
        <fieldset>
          <legend className={label}>シラバス上の扱い</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {BOOK_ROLES.map((r) => (
              <label key={r.value} className={pill}>
                <input type="radio" name="book_role" value={r.value} defaultChecked={r.value === (initial?.book_role ?? "")} className="accent-brand-700" />
                {r.label}
              </label>
            ))}
          </div>
        </fieldset>
      </Section>

      <Section title="商品の詳細">
        <label className={label}>
          分野
          <select name="category" className={input} defaultValue={initial?.category ?? ""}>
            <option value="">選択しない</option>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend className={label}>
            商品の状態<Req />
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {CONDITIONS.map((c, i) => (
              <label key={c} className={pill}>
                <input type="radio" name="condition" value={c} defaultChecked={initial ? c === initial.condition : i === 1} className="accent-brand-700" />
                {c}
              </label>
            ))}
          </div>
        </fieldset>
        <label className={label}>
          商品の説明
          <textarea name="description" rows={5} maxLength={1000} defaultValue={initial?.description ?? ""} className="mt-2 w-full rounded-lg border border-zinc-300 bg-white p-3 text-base font-normal dark:border-zinc-700 dark:bg-zinc-900" placeholder="書き込みの量、付属品の有無など" />
          <span className={hint}>※ コピー本・PDF・過去問の解答は出品できません。</span>
        </label>
      </Section>

      <Section title="価格と支払い">
        <fieldset>
          <legend className={label}>
            価格の設定<Req />
          </legend>
          <input type="hidden" name="mode" value={mode} />
          <div className="mt-2 grid grid-cols-2 gap-2">
            {PRICE_MODES.map((m) => (
              <button
                type="button"
                key={m.value}
                onClick={() => setMode(m.value)}
                aria-pressed={mode === m.value}
                className={`rounded-lg border px-3 py-2.5 text-left text-sm ${
                  mode === m.value
                    ? "border-brand-700 bg-brand-50 dark:border-brand-400 dark:bg-brand-950"
                    : "border-zinc-300 dark:border-zinc-700"
                }`}
              >
                <span className="block font-semibold">{m.label}</span>
                <span className="mt-0.5 block text-xs text-zinc-500">{m.note}</span>
              </button>
            ))}
          </div>

          {mode === "fixed" && (
            <label className={`${label} mt-5`}>
              販売価格（¥10〜100,000）
              <div className="mt-2 flex items-center gap-2">
                <span className="text-zinc-500">¥</span>
                <input name="price" type="number" min={10} max={100000} step={10} required defaultValue={initial && initial.price > 0 ? initial.price : undefined} className={`${field} text-right`} placeholder="500" />
              </div>
            </label>
          )}
          {mode === "free" && (
            <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2.5 text-xs text-zinc-700 dark:bg-rose-950/40 dark:text-zinc-300">
              🎁 無料で出品すると、受け取った方から<strong>お礼（ジュース代など）</strong>が PayPay で届くことがあります。相手の任意です。
            </p>
          )}
        </fieldset>

        {mode !== "free" && (
          <fieldset>
            <legend className={label}>支払い方法</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {PAY_METHODS.map((m) => (
                <label key={m.value} className={pill}>
                  <input type="radio" name="pay_method" value={m.value} defaultChecked={m.value === (initial?.pay_method ?? "paypay")} className="accent-brand-700" />
                  {m.label}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <p className="rounded-lg bg-zinc-100 px-3 py-2.5 text-xs text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
          📍 受け渡しの日時と場所は、取引が成立してからチャットで決めます（1階の地図で場所を送れます）。
        </p>
      </Section>

      <div className="mt-8 space-y-3">
        {state.error && (
          <p role="alert" className="rounded-lg bg-red-100 px-4 py-2.5 text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
            {state.error}
          </p>
        )}
        <button disabled={pending || uploading} className="h-11 w-full rounded-lg bg-brand-700 text-sm font-semibold text-white disabled:opacity-50 dark:bg-brand-500 dark:text-zinc-950">
          {pending ? pendingLabel : uploading ? "写真をアップロード中…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
