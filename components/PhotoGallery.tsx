"use client";

import { useRef, useState } from "react";
import { photoUrl } from "@/lib/photos";

// 商品ページの写真。横にスワイプで切り替え、下の小さい写真を押してもジャンプできる
export default function PhotoGallery({ photos, title }: { photos: string[]; title: string }) {
  const [active, setActive] = useState(0);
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
          <div key={p} className="aspect-[3/4] w-full shrink-0 snap-center bg-zinc-100 dark:bg-zinc-900">
            {/* eslint-disable-next-line @next/next/no-img-element -- 画像変換の無料枠を使わないよう、そのまま表示 */}
            <img
              src={photoUrl(p)}
              alt={`${title}（${i + 1}枚目）`}
              loading={i === 0 ? "eager" : "lazy"}
              className="h-full w-full object-contain"
            />
          </div>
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
    </div>
  );
}
