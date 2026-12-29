// デモ版のサイトかどうか（Vercel のデモのプロジェクトだけ NEXT_PUBLIC_DEMO=1）。
// 値は作るとき（next build）に決まるので、本番ではデモ用の部分は動かない。
export const isDemo = process.env.NEXT_PUBLIC_DEMO === "1";

// 見本の写真（public/demo/ の中）。出品をためすときに選べる物だけ。DB には「demo/◯◯.jpg」の形で入る
export const DEMO_PHOTOS = [
  "demo/economics.jpg",
  "demo/python.jpg",
  "demo/infolaw.jpg",
  "demo/statistics.jpg",
  "demo/english.jpg",
  "demo/vocab.jpg",
  "demo/calculator.jpg",
  "demo/stand.jpg",
];
export const isDemoPhoto = (path: string) => isDemo && /^demo\/[a-z0-9-]{1,40}\.jpg$/.test(path);
