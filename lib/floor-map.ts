// 市ヶ谷田町キャンパス1階の地図（チャットで待ち合わせのピンを置くのに使う）。
// 絵は iTL 1F Map（https://itl-1f-map.vercel.app/）の物を、作者の許可をもらってそのまま使っている。
//
// ピンの位置は、横 0〜100・縦 0〜170 のマス目で保存する（DB の messages_pin_check と同じ）。
// これは前の地図の時に決めたもの。変えると、すでに送られたピンがずれるので、絵の座標に直すのはここだけでする。

// 地図の絵の大きさ
export const MAP_W = 600;
export const MAP_H = 1100;

// 建物の外の壁の位置。同じ壁どうしを重ねて、マス目と絵を対応させる
const GRID = { left: 1.7, right: 93, top: 1.7, bottom: 169 };
const ART = { left: 50, right: 550, top: 50, bottom: 1050 };
const sx = (ART.right - ART.left) / (GRID.right - GRID.left);
const sy = (ART.bottom - ART.top) / (GRID.bottom - GRID.top);

export type Pin = { x: number; y: number };

// 保存した位置 → 絵の上の位置
export const toArt = (p: Pin): Pin => ({ x: ART.left + (p.x - GRID.left) * sx, y: ART.top + (p.y - GRID.top) * sy });

// 絵の上の位置 → 保存する位置（小数1けた。範囲からはみ出したら端に寄せる）
export function toGrid(p: Pin): Pin {
  const fit = (v: number, max: number) => Math.round(Math.min(max, Math.max(0, v)) * 10) / 10;
  return { x: fit(GRID.left + (p.x - ART.left) / sx, 100), y: fit(GRID.top + (p.y - ART.top) / sy, 170) };
}
