"use client";

import { useActionState, useState } from "react";
import BookCover from "@/components/BookCover";
import MeetMap from "@/components/MeetMap";
import { MEET_PLACES } from "@/lib/meet-spots";
import { createListing, type SellState } from "./actions";

// lib/listings.ts はサーバー用のコードを含むので、選択肢はここに書く（中身は同じにしておく）
const CATEGORIES = ["情報技術", "法・政策", "国際・社会", "英語・語学", "数理・教養"];
const CONDITIONS = ["新品同様", "書き込み少し", "書き込み多め"];
const PRICE_MODES = [
  { value: "fixed", label: "値段を決める", note: "いくらで譲るか決める" },
  { value: "free", label: "無料", note: "タダで譲る" },
] as const;
const BOOK_ROLES = [
  { value: "", label: "わからない" },
  { value: "required", label: "指定教科書" },
  { value: "reference", label: "参考図書" },
] as const;
const PAY_METHODS = [
  { value: "paypay", label: "PayPay" },
  { value: "any", label: "どちらでもOK" },
  { value: "cash", label: "現金" },
] as const;
const input = "mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base dark:border-zinc-700 dark:bg-zinc-900";

export default function SellPage() {
  const [state, formAction, pending] = useActionState<SellState, FormData>(createListing, {});
  const [title, setTitle] = useState("");
  const [mode, setMode] = useState<"fixed" | "free">("fixed");
  const [place, setPlace] = useState(MEET_PLACES[0]);

  return (
    <main className="mx-auto w-full pb-8 md:max-w-2xl">
      <h1 className="mt-4 text-xl font-bold">教科書を出品する</h1>

      <form action={formAction} className="mt-4 space-y-5">
        <div className="flex gap-4">
          <div className="w-24 shrink-0">
            <BookCover title={title || "教科書名"} color="#2e7d5b" />
          </div>
          <div className="flex flex-1 flex-col justify-center rounded-lg border-2 border-dashed border-zinc-300 p-3 text-center text-sm text-zinc-500 dark:border-zinc-700">
            写真を追加（最大4枚）
            <span className="mt-1 text-xs">※ 写真は次のアップデートで使えるようになります</span>
          </div>
        </div>

        {/* みんな授業名で探すので、授業名がいちばん上 */}
        <label className="block text-sm font-bold">
          授業名 <span className="text-red-600">*</span>
          <input name="course" required maxLength={60} className={input} placeholder="例：統計学入門" />
        </label>
        <label className="block text-sm font-bold">
          教科書名 <span className="text-red-600">*</span>
          <input name="title" required maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} className={input} placeholder="例：ゼロから始める統計入門" />
          <span className="mt-1 block text-xs font-normal text-zinc-500">シラバスの『 』の中をそのままコピペでOK</span>
        </label>
        <label className="block text-sm font-bold">
          先生名
          <input name="professor" maxLength={40} className={input} placeholder="例：佐藤先生" />
        </label>

        <fieldset>
          <legend className="text-sm font-bold">シラバスでは</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {BOOK_ROLES.map((r) => (
              <label key={r.value} className="flex items-center gap-2 rounded-full border border-zinc-300 px-3 py-1.5 text-sm has-[:checked]:border-brand-700 has-[:checked]:bg-brand-50 dark:border-zinc-700 dark:has-[:checked]:bg-brand-950">
                <input type="radio" name="book_role" value={r.value} defaultChecked={r.value === ""} className="accent-brand-700" />
                {r.label}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block text-sm font-bold">
          分野
          <select name="category" className={input} defaultValue="">
            <option value="">選ばない</option>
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
                <input type="radio" name="condition" value={c} defaultChecked={i === 1} className="accent-brand-700" />
                {c}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-bold">
            値段の決め方 <span className="text-red-600">*</span>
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
                <span className="mt-0.5 block text-[11px] leading-snug text-zinc-500">{m.note}</span>
              </button>
            ))}
          </div>

          {mode === "fixed" && (
            <label className="mt-3 block text-sm font-bold">
              価格
              <div className="mt-1 flex items-center gap-2">
                <span>¥</span>
                <input name="price" type="number" min={10} max={100000} step={10} required className={`${input} mt-0`} placeholder="500" />
              </div>
            </label>
          )}
          {mode === "free" && (
            <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs leading-relaxed text-zinc-700 dark:bg-rose-950/40 dark:text-zinc-300">
              🎁 無料でゆずると、受け取った人が<strong>お礼（ジュース代など）</strong>を PayPay で送ってくれることがあります（相手が決めること・任意です）。
            </p>
          )}
        </fieldset>

        {mode !== "free" && (
          <fieldset>
            <legend className="text-sm font-bold">受け取り方</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {PAY_METHODS.map((m) => (
                <label
                  key={m.value}
                  className="flex items-center gap-2 rounded-full border border-zinc-300 px-3 py-1.5 text-sm has-[:checked]:border-brand-700 has-[:checked]:bg-brand-50 dark:border-zinc-700 dark:has-[:checked]:bg-brand-950"
                >
                  <input type="radio" name="pay_method" value={m.value} defaultChecked={m.value === "paypay"} className="accent-brand-700" />
                  {m.label}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <div>
          <p className="text-sm font-bold">受け渡し場所</p>
          <p className="mt-0.5 text-xs text-zinc-500">地図のピンを押すか、下から選んでください。</p>
          <input type="hidden" name="meet_place" value={place} />
          <div className="mt-2">
            <MeetMap selected={place} onSelect={setPlace} />
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {MEET_PLACES.map((p) => (
              <button
                type="button"
                key={p}
                onClick={() => setPlace(p)}
                className={`rounded-full border px-3 py-1 text-sm ${
                  place === p
                    ? "border-brand-700 bg-brand-700 text-white dark:border-brand-500 dark:bg-brand-500 dark:text-zinc-950"
                    : "border-zinc-300 dark:border-zinc-700"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <label className="block text-sm font-bold">
          コメント
          <textarea name="description" rows={4} maxLength={1000} className={input} placeholder="書き込みの量、使った授業、付属品など" />
        </label>

        <p className="text-xs text-zinc-500">コピー本・PDF・過去問の解答は出品できません。</p>

        {state.error && (
          <p role="alert" className="rounded-lg bg-red-100 px-4 py-2 text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
            {state.error}
          </p>
        )}

        <button disabled={pending} className="w-full rounded-full bg-brand-700 py-3 font-bold text-white disabled:opacity-50 dark:bg-brand-500 dark:text-zinc-950">
          {pending ? "出品しています…" : "出品する"}
        </button>
      </form>
    </main>
  );
}
