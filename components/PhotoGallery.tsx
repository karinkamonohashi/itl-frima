"use client";

import { useRef, useState } from "react";
import { photoUrl } from "@/lib/photos";
import Lightbox from "./Lightbox";

// 商品ページの写真。横にスワイプで切り替え、下の小さい写真を押してもジャンプできる。
// 写真を押すと、画面いっぱいに大きく見られる
export default function PhotoGallery({ photos, title }: { photos: string[]; title: string }) {
  const [active, setActive] = useState(0);
  const [big, setBig] = useState<number | null>(null); // 拡大して見ている写真の番号
  const strip = useRef<HTMLDivElement>(null);

  function go(i: number) {
    const el = strip.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  }

  return (
    <div>
      <div
        ref={strip}
        onScroll={(e) => {
          const el = e.currentTarget;
          setActive(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-md [scrollbar-width:none]"
      >
        {photos.map((p, i) => (
          <button
            type="button"
            key={p}
            onClick={() => setBig(i)}
            aria-label={`${i + 1}枚目を大きく見る`}
            className="relative aspect-[3/4] w-full shrink-0 snap-center bg-zinc-100 dark:bg-zinc-900"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- 画像変換の無料枠を使わないよう、そのまま表示 */}
            <img
              src={photoUrl(p)}
              alt={`${title}（${i + 1}枚目）`}
              loading={i === 0 ? "eager" : "lazy"}
              className="h-full w-full object-contain"
            />
            <span className="absolute bottom-2 right-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] text-white">🔍 拡大</span>
          </button>
        ))}
      </div>
      {photos.length > 1 && (
        <div className="mt-2 flex justify-center gap-2">
          {photos.map((p, i) => (
            <button
              key={p}
              type="button"
              onClick={() => go(i)}
              aria-label={`${i + 1}枚目を見る`}
              className={`h-14 w-11 overflow-hidden rounded ring-2 ${i === active ? "ring-brand-700 dark:ring-brand-400" : "ring-transparent opacity-60"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- 小さい見本 */}
              <img src={photoUrl(p)} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
      {big !== null && (
        <Lightbox label="写真を大きく見る" onClose={() => setBig(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- 画像変換の無料枠を使わないよう、そのまま表示 */}
          <img src={photoUrl(photos[big])} alt={`${title}（${big + 1}枚目）`} className="max-h-[80dvh] w-auto max-w-full rounded-md object-contain" />
          {photos.length > 1 && (
            <div className="mt-3 flex items-center gap-4 text-white" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation(); // 矢印は押しても閉じない
                  setBig((big + photos.length - 1) % photos.length);
                }}
                aria-label="前の写真"
                className="h-10 w-10 rounded-full bg-white/15 text-xl"
              >
                ‹
              </button>
              <span className="text-sm tabular-nums">
                {big + 1} / {photos.length}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setBig((big + 1) % photos.length);
                }}
                aria-label="次の写真"
                className="h-10 w-10 rounded-full bg-white/15 text-xl"
              >
                ›
              </button>
            </div>
          )}
        </Lightbox>
      )}
    </div>
  );
}
