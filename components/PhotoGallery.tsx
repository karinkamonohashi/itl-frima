"use client";

import { useRef, useState } from "react";
import { photoUrl } from "@/lib/photos";
import Lightbox from "./Lightbox";
import { useT } from "./LangProvider";

// 商品ページの写真。横にスワイプで切り替え、下の小さい写真を押してもジャンプできる。
// 写真を押すと、画面いっぱいに大きく見られる
export default function PhotoGallery({ photos, title }: { photos: string[]; title: string }) {
  const [active, setActive] = useState(0);
  const t = useT();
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
        className="flex snap-x snap-mandatory overflow-x-auto rounded-xl shadow-lg shadow-black/10 [scrollbar-width:none]"
      >
        {photos.map((p, i) => (
          <button
            type="button"
            key={p}
            onClick={() => setBig(i)}
            aria-label={t.gallery.viewLarge(i + 1)}
            className="relative aspect-[3/4] w-full shrink-0 snap-center bg-white dark:bg-zinc-800"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- 画像変換の無料枠を使わないよう、そのまま表示 */}
            <img
              src={photoUrl(p)}
              alt={t.gallery.alt(title, i + 1)}
              loading={i === 0 ? "eager" : "lazy"}
              className="h-full w-full object-contain"
            />
            <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white backdrop-blur-sm">{t.common.zoom}</span>
          </button>
        ))}
      </div>
      {photos.length > 1 && (
        <div className="mt-3 flex justify-center gap-2">
          {photos.map((p, i) => (
            <button
              key={p}
              type="button"
              onClick={() => go(i)}
              aria-label={t.gallery.view(i + 1)}
              className={`h-14 w-11 overflow-hidden rounded-md ring-2 ring-offset-2 ring-offset-zinc-100 transition dark:ring-offset-zinc-900 ${i === active ? "ring-brand-700 dark:ring-brand-400" : "ring-transparent opacity-60"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- 小さい見本 */}
              <img src={photoUrl(p)} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
      {big !== null && (
        <Lightbox label={t.gallery.lightbox} onClose={() => setBig(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- 画像変換の無料枠を使わないよう、そのまま表示 */}
          <img src={photoUrl(photos[big])} alt={t.gallery.alt(title, big + 1)} className="max-h-[80dvh] w-auto max-w-full rounded-md object-contain" />
          {photos.length > 1 && (
            <div className="mt-3 flex items-center gap-4 text-white" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation(); // 矢印は押しても閉じない
                  setBig((big + photos.length - 1) % photos.length);
                }}
                aria-label={t.gallery.prev}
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
                aria-label={t.gallery.next}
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
