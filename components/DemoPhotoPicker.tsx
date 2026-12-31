"use client";

import { useState } from "react";
import { DEMO_PHOTOS } from "@/lib/demo";
import { MAX_PHOTOS, photoUrl } from "@/lib/photos";
import { useT } from "./LangProvider";

// デモ版の出品フォームの写真欄。ファイルは送れないようにして、見本の写真から選ぶ。
// 押した順に並び、1枚目が表紙になる。もう一度押すと外れる
export default function DemoPhotoPicker({ initial = [] }: { initial?: string[] }) {
  const [picked, setPicked] = useState<string[]>(initial);
  const t = useT();
  const options = [...new Set([...initial, ...DEMO_PHOTOS])];

  function toggle(p: string) {
    setPicked((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : prev.length < MAX_PHOTOS ? [...prev, p] : prev));
  }

  return (
    <div data-guide="photos">
      <input type="hidden" name="photos" value={JSON.stringify(picked)} />
      <div className="grid grid-cols-4 gap-2 sm:max-w-md">
        {options.map((p, i) => {
          const n = picked.indexOf(p);
          return (
            <button
              key={p}
              type="button"
              onClick={() => toggle(p)}
              aria-pressed={n >= 0}
              aria-label={t.photos.alt(i + 1)}
              className={`relative aspect-[3/4] overflow-hidden rounded-md bg-zinc-200 dark:bg-zinc-800 ${n >= 0 ? "ring-2 ring-brand-700 ring-offset-2 ring-offset-background dark:ring-brand-400" : ""}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- 画像変換の無料枠を使わないよう、そのまま表示 */}
              <img src={photoUrl(p)} alt="" loading="lazy" className="h-full w-full object-cover" />
              {n >= 0 && (
                <span className="absolute inset-x-0 bottom-0 bg-brand-700/90 py-0.5 text-center text-xs font-bold text-white">
                  {n === 0 ? t.photos.cover : n + 1}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="mt-1.5 text-xs text-zinc-500">{t.demo.photoHint(MAX_PHOTOS)}</p>
    </div>
  );
}
