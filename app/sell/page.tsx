"use client";

import { useState } from "react";
import BookCover from "@/components/BookCover";
import MeetMap from "@/components/MeetMap";
import { CATEGORIES } from "@/lib/sample-listings";
import { MEET_PLACES } from "@/lib/meet-spots";

const CONDITIONS = ["新品同様", "書き込み少し", "書き込み多め"];
const input = "mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base dark:border-zinc-700 dark:bg-zinc-900";

export default function SellPage() {
  const [title, setTitle] = useState("");
  const [free, setFree] = useState(false);
  const [done, setDone] = useState(false);
  const [place, setPlace] = useState(MEET_PLACES[0]);

  if (done) {
    return (
      <main className="py-16 text-center">
        <p className="text-2xl font-bold">出品できました（試作）</p>
        <p className="mt-2 text-sm text-zinc-500">
          試作版なので、まだ保存はされません。データベースにつなぐと、ここで本当に出品されます。
        </p>
        <button onClick={() => { setDone(false); setTitle(""); }} className="mt-6 text-sm underline">
          もう1冊出品する
        </button>
      </main>
    );
  }

  return (
    <main className="pb-8">
      <h1 className="mt-4 text-xl font-bold">教科書を出品する</h1>

      <form
        onSubmit={(e) => { e.preventDefault(); setDone(true); }}
        className="mt-4 space-y-5"
      >
        <div className="flex gap-4">
          <div className="w-24 shrink-0">
            <BookCover title={title || "書名"} color="#2e7d5b" />
          </div>
          <div className="flex flex-1 flex-col justify-center rounded-lg border-2 border-dashed border-zinc-300 p-3 text-center text-sm text-zinc-500 dark:border-zinc-700">
            📷 写真を追加（最大4枚）
            <span className="mt-1 text-xs">※ 試作版ではまだ使えません</span>
          </div>
        </div>

        <label className="block text-sm font-bold">
          書名 <span className="text-red-600">*</span>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} className={input} placeholder="例：情報法入門" />
        </label>
        <label className="block text-sm font-bold">
          ISBN（バーコードの数字）
          <input inputMode="numeric" className={input} placeholder="例：9784000000000" />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-bold">
            授業名
            <input className={input} placeholder="例：情報法概論" />
          </label>
          <label className="block text-sm font-bold">
            先生名
            <input className={input} placeholder="例：佐藤先生" />
          </label>
        </div>

        <label className="block text-sm font-bold">
          分野
          <select className={input} defaultValue="">
            <option value="">選んでください</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>

        <fieldset>
          <legend className="text-sm font-bold">状態 <span className="text-red-600">*</span></legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {CONDITIONS.map((c, i) => (
              <label key={c} className="flex items-center gap-2 rounded-full border border-zinc-300 px-3 py-1.5 text-sm has-[:checked]:border-emerald-700 has-[:checked]:bg-emerald-50 dark:border-zinc-700 dark:has-[:checked]:bg-emerald-950">
                <input type="radio" name="condition" defaultChecked={i === 1} className="accent-emerald-700" />
                {c}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label className="block text-sm font-bold">
            価格
            <div className="mt-1 flex items-center gap-2">
              <span>¥</span>
              <input type="number" min={0} step={10} disabled={free} required={!free} className={`${input} mt-0 disabled:opacity-40`} placeholder="500" />
            </div>
          </label>
          <label className="mt-2 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={free} onChange={(e) => setFree(e.target.checked)} className="h-4 w-4 accent-emerald-700" />
            無料で譲る
          </label>
        </div>

        <div>
          <p className="text-sm font-bold">受け渡し場所</p>
          <p className="mt-0.5 text-xs text-zinc-500">地図のピンを押すか、下から選んでください。</p>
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
                    ? "border-emerald-700 bg-emerald-700 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950"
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
          <textarea rows={4} className={input} placeholder="書き込みの量、使った授業、付属品など" />
        </label>

        <p className="text-xs text-zinc-500">
          コピー本・PDF・過去問の解答は出品できません。
        </p>

        <button className="w-full rounded-full bg-emerald-700 py-3 font-bold text-white dark:bg-emerald-500 dark:text-zinc-950">
          出品する
        </button>
      </form>
    </main>
  );
}
