// 市ヶ谷田町キャンパス1階の簡易マップのデータ（チャットで待ち合わせのピンを置くのに使う）。
// 大学の案内パンフレットの1階図をもとに、部屋の位置をおおまかに写したもの（簡略化してある）。
// 座標は横 100 × 縦 170 のマス目（左上が 0,0）。下側が正面入口。

export type Area = {
  name: string;
  en: string; // 英語の画面で出す名前
  x: number;
  y: number;
  w: number;
  h: number;
  kind: "room" | "core";
  small?: boolean; // 小さい部屋は文字も小さく
  icon?: Icon; // 部屋の名前の上に出す小さな絵
  labelX?: number; // 名前のまん中（ほかの部屋と重なって見えない所をよけるとき）
};

export type Icon = "health" | "stairs" | "elevator" | "shop" | "wc";

// 建物の外形（この中が通路・ホール）
export const OUTLINE = "1.7,1.7 82,1.7 82,62 93,66 93,169 1.7,169";

// 開けた場所の名前（床に書く文字）
export const OPEN_LABELS = [
  { name: "コミュニケーションホール", short: "コミュニケ…", en: "Communication Hall", enShort: "Comm. Hall", x: 4, y: 40 },
  { name: "エントランスホール", short: "エントランスホール", en: "Entrance Hall", enShort: "Entrance Hall", x: 30, y: 148 },
];

export const AREAS: Area[] = [
  { name: "保健センター", en: "Health Center", x: 42, y: 1.7, w: 40, h: 31.7, kind: "room", icon: "health" },
  { name: "学生相談室", en: "Counsel", x: 43.1, y: 17.3, w: 8.6, h: 16.1, kind: "room", small: true },
  { name: "庶務課", en: "Admin", x: 65.5, y: 17.3, w: 8.6, h: 15.5, kind: "room", small: true },
  { name: "中央管理室", en: "Control", x: 74.1, y: 17.3, w: 7.9, h: 15.5, kind: "room", small: true },
  { name: "階段", en: "Stairs", x: 48.3, y: 41.4, w: 26.4, h: 10.4, kind: "core", icon: "stairs" },
  { name: "エレベーター", en: "Elevator", x: 44.3, y: 61, w: 32.8, h: 15, kind: "core", icon: "elevator", labelX: 55.5 },
  { name: "C's shop", en: "C's shop", x: 1.7, y: 76, w: 25.3, h: 28, kind: "room", icon: "shop" },
  { name: "トイレ", en: "Restrooms", x: 62.6, y: 96, w: 30.4, h: 27, kind: "room", icon: "wc" },
];

// 開けた場所（待ち合わせしやすい所）。うすく色をつける
export const HALLS = [
  { key: "comm", points: "1.7,1.7 42,1.7 42,33.4 44.3,33.4 44.3,76 27,76 27,104 1.7,104" },
  { key: "entrance", points: "1.7,124 93,124 93,169 1.7,169" },
] as const;

// 名前のない丸い部屋（エレベーターの右下）
export const ROUND_ROOM = { cx: 80.5, cy: 80, r: 13.8 };

// マップの大きさ（ピンの位置はこの範囲。DB の messages_pin_check と同じ）
export const MAP_W = 100;
export const MAP_H = 170;
