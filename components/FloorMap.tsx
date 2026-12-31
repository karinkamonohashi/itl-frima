"use client";

import { MAP_H, MAP_W, toArt, toGrid, type Pin } from "@/lib/floor-map";
import { useT } from "./LangProvider";

// 市ヶ谷田町キャンパス1階の地図。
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
  const at = pin ? toArt(pin) : null;
  const scale = small ? 9.2 : 7.5; // ピンの大きさ。小さい表示では、見えるように大きくする
  // 上の端の近くのピンは、頭が切れないように上をあける。選んでいる途中は地図が動くと困るので、しない
  const top = at && !onPick ? Math.min(0, at.y - scale * 9) : 0;

  function pick(e: React.MouseEvent<SVGSVGElement>) {
    if (!onPick) return;
    // 画面上の押した位置 → 地図の絵の座標に変える
    const svg = e.currentTarget;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    onPick(toGrid(pt.matrixTransform(ctm.inverse())));
  }

  return (
    <svg
      viewBox={`0 ${top} ${MAP_W} ${MAP_H - top}`}
      onClick={pick}
      className={`mx-auto block w-full select-none bg-black ${small ? "" : large ? "max-h-[78dvh]" : "max-w-[320px]"} ${onPick ? "cursor-crosshair touch-manipulation" : ""}`}
      role="img"
      aria-label={pin ? t.place.mapLabelPin : t.place.mapLabel}
    >
      <image href="/map/itl-1f-map.svg" width={MAP_W} height={MAP_H} />
      {at && (
        <g transform={`translate(${at.x} ${at.y}) scale(${scale})`} className="pointer-events-none">
          {/* 場所を選んでいる時だけ、まわりがふわっと広がる（動きを減らす設定の人には出さない） */}
          {onPick && <circle r={3.2} className="origin-center fill-[#e0283f]/40 [transform-box:fill-box] motion-safe:animate-ping" />}
          <ellipse cy={0.2} rx={2.2} ry={0.8} className="fill-black/20" />
          <path d="M0 0 C-3.4 -3.8 -3.4 -8.2 0 -8.2 C3.4 -8.2 3.4 -3.8 0 0Z" className="fill-[#e0283f] stroke-white" strokeWidth={0.6} />
          <circle cy={-5.4} r={1.2} className="fill-white" />
        </g>
      )}
    </svg>
  );
}
