"use client";

import { useId } from "react";
import { AREAS, HALLS, MAP_H, MAP_W, OPEN_LABELS, OUTLINE, ROUND_ROOM, type Icon } from "@/lib/floor-map";
import { useLang, useT } from "./LangProvider";

export type Pin = { x: number; y: number };

// 部屋の小さな絵（24×24 の線画。自作）
const ICONS: Record<Icon, string> = {
  health: "M12 5v14M5 12h14",
  stairs: "M3 20h5v-5h5v-5h5V5h3",
  elevator: "M5 3h14v18H5zM9 10l3-3 3 3M9 14l3 3 3-3",
  shop: "M5 8h14l-1.2 12H6.2zM9 8V7a3 3 0 0 1 6 0v1",
  wc: "", // トイレは絵ではなく「WC」の文字にする（小さくても読める）
};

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
  // 1つの画面に地図がいくつも出るので、模様や影の名前が重ならないようにする
  const uid = useId().replace(/:/g, "");
  const dots = `dots-${uid}`;
  const shadow = `shadow-${uid}`;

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

  const label = (size: number) => ({ fontSize: size, fontWeight: 600, letterSpacing: 0.1 });

  return (
    <svg
      viewBox={`-3 -3 ${MAP_W + 6} ${MAP_H + 12}`}
      onClick={pick}
      className={`mx-auto block w-full select-none ${small ? "" : large ? "max-h-[78dvh]" : "max-w-[320px]"} ${onPick ? "cursor-crosshair touch-manipulation" : ""}`}
      role="img"
      aria-label={pin ? t.place.mapLabelPin : t.place.mapLabel}
    >
      <defs>
        {/* 床の、うすい点の模様 */}
        <pattern id={dots} width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="0.28" className="fill-zinc-300 dark:fill-zinc-700" />
        </pattern>
        <filter id={shadow} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="0.6" stdDeviation="0.8" floodOpacity="0.12" />
        </filter>
      </defs>

      {/* 建物の床（影 → 床の色 → 点の模様） */}
      <polygon points={OUTLINE} filter={`url(#${shadow})`} className="fill-white dark:fill-zinc-900" />
      <polygon points={OUTLINE} fill={`url(#${dots})`} />

      {/* 開けた場所（待ち合わせしやすい所）に、うすく色をつける */}
      {HALLS.map((h) => (
        <polygon
          key={h.key}
          points={h.points}
          className={h.key === "entrance" ? "fill-amber-100/60 dark:fill-amber-400/10" : "fill-sky-100/60 dark:fill-sky-400/10"}
        />
      ))}

      {/* 建物の外の壁 */}
      <polygon
        points={OUTLINE}
        fill="none"
        strokeLinejoin="round"
        strokeWidth={1.4}
        className="stroke-zinc-800 dark:stroke-zinc-300"
      />

      {/* 部屋 */}
      {AREAS.map((a) => {
        const showText = !(small && a.small);
        // 大きい部屋は、絵と名前を上の方に。保健センターは中に小さい部屋があるので上に寄せる
        const cy = a.small ? a.y + a.h / 2 : a.y + Math.min(a.h / 2, a.icon === "health" ? 7.5 : 14);
        const side = a.kind === "core"; // 階段・エレベーターは横長なので、絵を名前の左に置く
        const fs = a.small ? 1.7 : small ? 4.2 : 3;
        const iconSize = small ? 6 : 4.6;
        const name = en ? a.en : a.name;
        // 横に並べるとき：絵＋すき間＋名前 の幅を出して、まん中にそろえる（日本語は1文字＝文字の大きさ、英語はその半分くらい）
        const textW = name.length * fs * (en ? 0.55 : 1);
        const mid = a.labelX ?? a.x + a.w / 2;
        const startX = mid - (iconSize + 1.2 + textW) / 2;
        return (
          <g key={a.name}>
            <rect
              x={a.x + 0.4}
              y={a.y + 0.4}
              width={a.w - 0.8}
              height={a.h - 0.8}
              rx={a.small ? 0.8 : 1.6}
              strokeWidth={0.45}
              className={
                a.kind === "core"
                  ? "fill-zinc-200 stroke-zinc-400 dark:fill-zinc-700 dark:stroke-zinc-500"
                  : "fill-zinc-100 stroke-zinc-300 dark:fill-zinc-800 dark:stroke-zinc-600"
              }
            />
            {a.icon === "wc" && (
              <g>
                <rect x={a.x + a.w / 2 - iconSize * 0.75} y={cy - iconSize - 1.2} width={iconSize * 1.5} height={iconSize} rx={1} className="fill-zinc-600 dark:fill-zinc-300" />
                <text x={a.x + a.w / 2} y={cy - iconSize / 2 - 1.1} textAnchor="middle" dominantBaseline="central" className="fill-white dark:fill-zinc-900" style={{ fontSize: iconSize * 0.62, fontWeight: 800 }}>
                  WC
                </text>
              </g>
            )}
            {a.icon && a.icon !== "wc" && !(small && side) && (
              <svg
                x={side ? startX : a.x + a.w / 2 - iconSize / 2}
                y={side ? cy - iconSize / 2 : cy - iconSize - 1.2}
                width={iconSize}
                height={iconSize}
                viewBox="0 0 24 24"
                fill="none"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className={a.icon === "health" ? "stroke-[#e0283f]" : "stroke-zinc-600 dark:stroke-zinc-300"}
              >
                <path d={ICONS[a.icon]} />
              </svg>
            )}
            {showText && (
              <text
                x={side && !small ? startX + iconSize + 1.2 + textW / 2 : mid}
                y={a.icon && !side ? cy + (small ? 2.6 : 2) : cy}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-zinc-700 dark:fill-zinc-200"
                style={label(fs)}
              >
                {name}
              </text>
            )}
          </g>
        );
      })}
      <circle
        cx={ROUND_ROOM.cx}
        cy={ROUND_ROOM.cy}
        r={ROUND_ROOM.r - 0.4}
        strokeWidth={0.45}
        className="fill-zinc-100 stroke-zinc-300 dark:fill-zinc-800 dark:stroke-zinc-600"
      />

      {/* 開けた場所の名前 */}
      {OPEN_LABELS.map((l) => (
        <text
          key={l.name}
          x={l.x}
          y={l.y}
          className={l.x > 20 ? "fill-amber-800 dark:fill-amber-300" : "fill-sky-800 dark:fill-sky-300"}
          style={label(small ? 4 : 3.2)}
        >
          {en ? (small ? l.enShort : l.en) : small ? l.short : l.name}
        </text>
      ))}

      {/* 正面入口：建物の外から、中に向かう矢印 */}
      <rect x={42} y={167.6} width={17} height={2.8} rx={1.4} className="fill-white dark:fill-zinc-900" />
      <path d="M50.5 177.5v-6.5M47.5 173.8l3-3 3 3" fill="none" strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" className="stroke-zinc-800 dark:stroke-zinc-200" />
      <text x={56} y={176} className="fill-zinc-700 dark:fill-zinc-200" style={label(small ? 3.6 : 2.6)}>
        {t.place.entrance}
      </text>

      {/* 待ち合わせのピン */}
      {pin && (
        <g transform={`translate(${pin.x} ${pin.y}) scale(${small ? 1.6 : 1.3})`} className="pointer-events-none">
          {/* 場所を選んでいる時だけ、まわりがふわっと広がる（動きを減らす設定の人には出さない） */}
          {onPick && (
            <circle r={3.2} className="origin-center fill-[#e0283f]/30 [transform-box:fill-box] motion-safe:animate-ping" />
          )}
          <ellipse cy={0.2} rx={2.2} ry={0.8} className="fill-black/20" />
          <path d="M0 0 C-3.4 -3.8 -3.4 -8.2 0 -8.2 C3.4 -8.2 3.4 -3.8 0 0Z" className="fill-[#e0283f] stroke-white" strokeWidth={0.6} />
          <circle cy={-5.4} r={1.2} className="fill-white" />
        </g>
      )}
    </svg>
  );
}
