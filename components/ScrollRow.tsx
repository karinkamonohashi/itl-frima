"use client";

import { Children, useEffect, useRef, useState } from "react";
import { useT } from "@/components/LangProvider";

// 横にスクロールする列。スマホは指で、パソコンは右上の ‹ › ボタンでも動かせる。
// ボタンは、列が画面からはみ出している時だけ出す
export default function ScrollRow({ heading, children }: { heading: React.ReactNode; children: React.ReactNode }) {
  const row = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true }); // 左の端・右の端が見えているか
  const t = useT();
  const count = Children.count(children);

  // 最初と最後のカードが見えているかを、ブラウザに見張ってもらう
  useEffect(() => {
    const el = row.current;
    const first = el?.firstElementChild;
    const last = el?.lastElementChild;
    if (!el || !first || !last) return;
    const seen = new IntersectionObserver(
      (list) => {
        for (const e of list) {
          const on = e.intersectionRatio > 0.9;
          setEdge((p) => ({ start: e.target === first ? on : p.start, end: e.target === last ? on : p.end }));
        }
      },
      { root: el, threshold: [0, 0.9, 0.95, 1] },
    );
    seen.observe(first);
    if (last !== first) seen.observe(last);
    return () => seen.disconnect();
  }, [count]);

  const move = (dir: 1 | -1) => {
    const el = row.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: calm ? "auto" : "smooth" });
  };
  const arrow = "flex h-10 w-10 items-center justify-center rounded-full border border-accent-900/30 text-xl leading-none disabled:opacity-30 dark:border-accent-400/40";

  return (
    <>
      <div className="flex items-center gap-3">
        {heading}
        {!(edge.start && edge.end) && (
          <div className="hidden gap-2 md:flex">
            <button type="button" onClick={() => move(-1)} disabled={edge.start} aria-label={t.common.scrollBack} className={arrow}>
              ‹
            </button>
            <button type="button" onClick={() => move(1)} disabled={edge.end} aria-label={t.common.scrollNext} className={arrow}>
              ›
            </button>
          </div>
        )}
      </div>
      <ul ref={row} className="no-scrollbar -mx-4 mt-3 flex snap-x snap-proximity scroll-px-4 gap-3 overflow-x-auto px-4 md:-mx-5 md:scroll-px-5 md:px-5">
        {children}
      </ul>
    </>
  );
}
