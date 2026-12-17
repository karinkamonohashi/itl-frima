"use client";

import { AREAS, SPOTS } from "@/lib/meet-spots";

// 1階の簡易マップ。selected のスポットを強調する。
// onSelect を渡すと、ピンを押して場所を選べる（出品フォーム用）。
export default function MeetMap({
  selected,
  onSelect,
}: {
  selected?: string; // スポット名
  onSelect?: (name: string) => void;
}) {
  return (
    <figure className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
      <svg viewBox="0 0 100 64" className="block w-full" role="img" aria-label="1階の受け渡しスポットマップ">
        {AREAS.map((a) => (
          <g key={a.name}>
            <rect
              x={a.x}
              y={a.y}
              width={a.w}
              height={a.h}
              rx={1.5}
              className={
                a.kind === "room"
                  ? "fill-zinc-200 dark:fill-zinc-800"
                  : a.kind === "core"
                    ? "fill-zinc-300 dark:fill-zinc-700"
                    : "fill-white stroke-zinc-300 dark:fill-zinc-950 dark:stroke-zinc-700"
              }
              strokeWidth={0.3}
            />
            <text
              x={a.x + 1.5}
              y={a.y + 3.6}
              className="fill-zinc-500"
              style={{ fontSize: a.kind === "core" ? 2 : 2.6 }}
            >
              {a.name}
            </text>
          </g>
        ))}
        {/* 正面入口の印 */}
        <path d="M46 64 L50 60 L54 64" className="fill-none stroke-zinc-400" strokeWidth={0.5} />

        {SPOTS.map((s) => {
          const on = s.name === selected;
          return (
            <g
              key={s.id}
              transform={`translate(${s.x} ${s.y})`}
              onClick={onSelect ? () => onSelect(s.name) : undefined}
              className={onSelect ? "cursor-pointer" : undefined}
              role={onSelect ? "button" : undefined}
              aria-label={onSelect ? `${s.name}を選ぶ` : undefined}
            >
              {/* 押しやすいように見えない大きめの当たり判定 */}
              {onSelect && <circle r={5} className="fill-transparent" />}
              {on && <circle r={4.2} className="fill-emerald-500/20" />}
              <path
                d="M0 0 C-2.6 -3 -2.6 -6.2 0 -6.2 C2.6 -6.2 2.6 -3 0 0Z"
                className={on ? "fill-emerald-600" : "fill-zinc-400 dark:fill-zinc-500"}
              />
              <circle cy={-4.3} r={0.9} className="fill-white" />
              {on && (
                <text y={-7.5} textAnchor="middle" className="fill-emerald-800 font-bold dark:fill-emerald-300" style={{ fontSize: 2.6 }}>
                  {s.name}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <figcaption className="border-t border-zinc-200 px-3 py-1.5 text-[11px] text-zinc-500 dark:border-zinc-800">
        市ヶ谷田町キャンパス 1階（配置はイメージです）
      </figcaption>
    </figure>
  );
}
