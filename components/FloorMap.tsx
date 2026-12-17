"use client";

import { AREAS, MAP_H, MAP_W, OPEN_LABELS, OUTLINE, ROUND_ROOM } from "@/lib/floor-map";
import { useLang, useT } from "./LangProvider";

export type Pin = { x: number; y: number };

// 市ヶ谷田町キャンパス1階の簡易マップ。
// onPick を渡すと、押したところにピンを置ける（チャットで場所を送るとき用）。
export default function FloorMap({
  pin,
  onPick,
  small = false,
  large = false,
}: {
  pin?: Pin | null;
  onPick?: (p: Pin) => void;
  small?: boolean; // チャットの中の小さい表示
  large?: boolean; // 拡大表示（画面の高さに合わせる）
}) {
  const t = useT();
  const en = useLang() === "en";
  function pick(e: React.MouseEvent<SVGSVGElement>) {
    if (!onPick) return;
    // 画面上の押した位置 → マップの座標に変える
    const svg = e.currentTarget;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const p = pt.matrixTransform(ctm.inverse());
    const clamp = (v: number, max: number) => Math.round(Math.min(max, Math.max(0, v)) * 10) / 10;
    onPick({ x: clamp(p.x, MAP_W), y: clamp(p.y, MAP_H) });
  }

  return (
    <svg
      viewBox={`-2 -2 ${MAP_W + 4} ${MAP_H + 4}`}
      onClick={pick}
      className={`mx-auto block w-full ${small ? "" : large ? "max-h-[78dvh]" : "max-w-[300px]"} ${onPick ? "cursor-crosshair touch-manipulation" : ""}`}
      role="img"
      aria-label={pin ? t.place.mapLabelPin : t.place.mapLabel}
    >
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
          {!(small && a.small) && (
            <text
              x={a.x + a.w / 2}
              y={a.small ? a.y + a.h / 2 : a.y + Math.min(a.h / 2, 9)}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-zinc-600 dark:fill-zinc-300"
              style={{ fontSize: a.small ? 1.9 : small ? 4.2 : 3 }}
            >
              {en ? a.en : a.name}
            </text>
          )}
        </g>
      ))}
      <circle {...ROUND_ROOM} className="fill-zinc-200 stroke-zinc-400 dark:fill-zinc-800 dark:stroke-zinc-600" strokeWidth={0.4} />

      {/* 開けた場所の名前 */}
      {OPEN_LABELS.map((l) => (
        <text key={l.name} x={l.x} y={l.y} className="fill-zinc-500" style={{ fontSize: small ? 4 : 3.2 }}>
          {en ? (small ? l.enShort : l.en) : small ? l.short : l.name}
        </text>
      ))}

      {/* 正面入口 */}
      <rect x={43} y={167.5} width={15} height={3} className="fill-brand-600/30" />
      <text x={50.5} y={166} textAnchor="middle" className="fill-zinc-500" style={{ fontSize: small ? 3.6 : 2.4 }}>
        {t.place.entrance}
      </text>

      {/* 待ち合わせのピン */}
      {pin && (
        <g transform={`translate(${pin.x} ${pin.y}) scale(${small ? 1.6 : 1.3})`} className="pointer-events-none">
          <circle r={4} className="fill-rose-500/25" />
          <path d="M0 0 C-3.2 -3.6 -3.2 -7.6 0 -7.6 C3.2 -7.6 3.2 -3.6 0 0Z" className="fill-rose-500" />
          <circle cy={-5.2} r={1.1} className="fill-white" />
        </g>
      )}
    </svg>
  );
}
