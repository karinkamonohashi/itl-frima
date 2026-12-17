"use client";

import { AREAS, OPEN_LABELS, OUTLINE, ROUND_ROOM, SPOTS } from "@/lib/meet-spots";

// 市ヶ谷田町キャンパス1階の簡易マップ。selected のスポットを強調する。
// onSelect を渡すと、ピンを押して場所を選べる（出品フォーム用）。
export default function MeetMap({
  selected,
  onSelect,
}: {
  selected?: string; // スポット名
  onSelect?: (name: string) => void;
}) {
  return (
    <figure className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900">
      <svg viewBox="-2 -2 104 174" className="mx-auto block w-full max-w-[260px]" role="img" aria-label="市ヶ谷田町キャンパス1階の受け渡しスポットマップ">
        {/* 建物の床 */}
        <polygon points={OUTLINE} className="fill-white stroke-zinc-400 dark:fill-zinc-950 dark:stroke-zinc-600" strokeWidth={0.6} />

        {/* 部屋 */}
        {AREAS.map((a) => (
          <g key={a.name}>
            <rect
              x={a.x}
              y={a.y}
              width={a.w}
              height={a.h}
              className={
                a.kind === "core"
                  ? "fill-zinc-300 stroke-zinc-400 dark:fill-zinc-700 dark:stroke-zinc-600"
                  : "fill-zinc-200 stroke-zinc-400 dark:fill-zinc-800 dark:stroke-zinc-600"
              }
              strokeWidth={0.4}
            />
            <text
              x={a.x + a.w / 2}
              y={a.small ? a.y + a.h / 2 : a.y + Math.min(a.h / 2, 9)}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-zinc-500 dark:fill-zinc-400"
              style={{ fontSize: a.small ? 1.9 : 3 }}
            >
              {a.name}
            </text>
          </g>
        ))}
        <circle {...ROUND_ROOM} className="fill-zinc-200 stroke-zinc-400 dark:fill-zinc-800 dark:stroke-zinc-600" strokeWidth={0.4} />

        {/* 開けた場所の名前 */}
        {OPEN_LABELS.map((l) => (
          <text key={l.name} x={l.x} y={l.y} className="fill-zinc-400 dark:fill-zinc-500" style={{ fontSize: 3.2 }}>
            {l.name}
          </text>
        ))}

        {/* 正面入口 */}
        <rect x={43} y={167.5} width={15} height={3} className="fill-emerald-600/30" />
        <text x={50.5} y={166} textAnchor="middle" className="fill-zinc-500" style={{ fontSize: 2.4 }}>
          正面入口
        </text>

        {/* ピン */}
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
              {onSelect && <circle cy={-3} r={6} className="fill-transparent" />}
              {on && <circle r={5} className="fill-emerald-500/25" />}
              <path
                d="M0 0 C-3.2 -3.6 -3.2 -7.6 0 -7.6 C3.2 -7.6 3.2 -3.6 0 0Z"
                className={on ? "fill-emerald-600" : "fill-zinc-400 dark:fill-zinc-500"}
              />
              <circle cy={-5.2} r={1.1} className="fill-white" />
              {on && (
                <text
                  y={-9.5}
                  textAnchor="middle"
                  className="fill-emerald-800 font-bold dark:fill-emerald-300"
                  style={{ fontSize: 3.4, paintOrder: "stroke", stroke: "var(--background)", strokeWidth: 1.2 }}
                >
                  {s.name}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <figcaption className="border-t border-zinc-200 bg-white px-3 py-1.5 text-[11px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
        市ヶ谷田町キャンパス 1階（案内図をもとに簡略化）
      </figcaption>
    </figure>
  );
}
