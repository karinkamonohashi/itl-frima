// 受け渡しスポットと、市ヶ谷田町キャンパス1階の簡易マップのデータ。
// 大学の案内パンフレットの1階図をもとに、部屋の位置をおおまかに写したもの（簡略化してある）。
// 座標は横 100 × 縦 170 のマス目（左上が 0,0）。下側が正面入口。

export type Area = {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: "room" | "core";
  small?: boolean; // 小さい部屋は文字も小さく
};
export type Spot = { id: string; name: string; hint: string; x: number; y: number };

// 建物の外形（この中が通路・ホール）
export const OUTLINE = "1.7,1.7 82,1.7 82,62 93,66 93,169 1.7,169";

// 開けた場所の名前（床に書く文字）
export const OPEN_LABELS = [
  { name: "コミュニケーションホール", x: 4, y: 40 },
  { name: "エントランスホール", x: 30, y: 148 },
];

export const AREAS: Area[] = [
  { name: "保健センター", x: 42, y: 1.7, w: 40, h: 31.7, kind: "room" },
  { name: "学生相談室", x: 43.1, y: 17.3, w: 8.6, h: 16.1, kind: "room", small: true },
  { name: "庶務課", x: 65.5, y: 17.3, w: 8.6, h: 15.5, kind: "room", small: true },
  { name: "中央管理室", x: 74.1, y: 17.3, w: 7.9, h: 15.5, kind: "room", small: true },
  { name: "階段", x: 48.3, y: 41.4, w: 26.4, h: 10.4, kind: "core" },
  { name: "エレベーター", x: 44.3, y: 61, w: 32.8, h: 15, kind: "core" },
  { name: "C's shop", x: 1.7, y: 76, w: 25.3, h: 28, kind: "room" },
  { name: "トイレ", x: 62.6, y: 96, w: 30.4, h: 27, kind: "room" },
];

// 名前のない丸い部屋（エレベーターの右下）
export const ROUND_ROOM = { cx: 80.5, cy: 80, r: 13.8 };

export const SPOTS: Spot[] = [
  { id: "entrance", name: "エントランスホール", hint: "正面入口を入ってすぐ", x: 50, y: 158 },
  { id: "hall", name: "コミュニケーションホール", hint: "ホールの中央あたり", x: 22, y: 55 },
  { id: "shop", name: "C's shop前", hint: "売店の入口の前", x: 34, y: 92 },
  { id: "elevator", name: "エレベーター前", hint: "1階エレベーターホール", x: 54, y: 86 },
];

export const OTHER_PLACE = "その他";
export const MEET_PLACES = [...SPOTS.map((s) => s.name), OTHER_PLACE];

export function findSpotByName(name: string) {
  return SPOTS.find((s) => s.name === name);
}
