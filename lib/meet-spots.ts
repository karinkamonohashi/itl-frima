// 受け渡しスポットと、1階の簡易マップのデータ。
// ⚠️ 部屋の配置は「仮」。実際の市ヶ谷田町キャンパス1階の配置を確認したら、
//    下の AREAS（部屋の四角）と SPOTS（ピンの位置）の数字を書き換える。
// 座標は横 100 × 縦 64 のマス目で指定する（左上が 0,0）。

export type Area = { name: string; x: number; y: number; w: number; h: number; kind: "room" | "open" | "core" };
export type Spot = { id: string; name: string; hint: string; x: number; y: number };

export const AREAS: Area[] = [
  { name: "エントランス", x: 38, y: 48, w: 24, h: 14, kind: "open" },
  { name: "ラウンジ", x: 4, y: 30, w: 32, h: 32, kind: "open" },
  { name: "図書室", x: 64, y: 4, w: 32, h: 28, kind: "room" },
  { name: "学生ラウンジ", x: 64, y: 36, w: 32, h: 26, kind: "open" },
  { name: "エレベーター", x: 40, y: 4, w: 10, h: 12, kind: "core" },
  { name: "階段", x: 52, y: 4, w: 8, h: 12, kind: "core" },
  { name: "事務室", x: 4, y: 4, w: 32, h: 22, kind: "room" },
];

export const SPOTS: Spot[] = [
  { id: "entrance", name: "1階エントランス", hint: "正面入口を入ってすぐ", x: 54, y: 58 },
  { id: "lounge", name: "1階ラウンジ", hint: "テーブル席のあたり", x: 20, y: 46 },
  { id: "library", name: "図書室前", hint: "図書室の入口の前", x: 70, y: 34 },
  { id: "student-lounge", name: "学生ラウンジ", hint: "窓側のソファのあたり", x: 82, y: 50 },
  { id: "elevator", name: "エレベーター前", hint: "1階エレベーターホール", x: 45, y: 20 },
];

export const OTHER_PLACE = "その他";
export const MEET_PLACES = [...SPOTS.map((s) => s.name), OTHER_PLACE];

export function findSpotByName(name: string) {
  return SPOTS.find((s) => s.name === name);
}
