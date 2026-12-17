// 画面づくり用のサンプル出品（架空のデータ）。
// あとで Supabase の listings テーブルから読み込む形に置き換える。

export type Condition = "新品同様" | "書き込み少し" | "書き込み多め";

export type Listing = {
  id: string;
  title: string;
  author: string;
  course: string; // 授業名
  professor: string; // 先生名
  category: string; // 分野
  condition: Condition;
  price: number; // 0 なら無料
  meetPlace: string; // 受け渡し場所
  description: string;
  seller: { nickname: string; grade: string; rating: number; trades: number };
  postedAt: string; // 表示用（例：「2時間前」）
  color: string; // 表紙の色（写真の代わり）
  status: "open" | "reserved" | "sold";
};

// 国際情報学部（iTL）向けの分野。授業の大まかなくくり
export const CATEGORIES = ["情報技術", "法・政策", "国際・社会", "英語・語学", "数理・教養"];

// 受け渡し場所（仮）。市ヶ谷田町キャンパスの地図ができたら、そこの名前に合わせる
export const MEET_PLACES = ["1階エントランス", "1階ラウンジ", "図書室前", "学生ラウンジ", "その他"];

export const SAMPLE_LISTINGS: Listing[] = [
  { id: "1", title: "情報法入門", author: "山本 健一", course: "情報法概論", professor: "佐藤先生", category: "法・政策", condition: "書き込み少し", price: 1200, meetPlace: "1階ラウンジ", description: "1年前期で使いました。重要なところに蛍光ペンで線を引いています。書き込みは数ページだけです。", seller: { nickname: "じょうほうほう", grade: "2年", rating: 4.9, trades: 7 }, postedAt: "12分前", color: "#1f4e79", status: "open" },
  { id: "2", title: "Python で学ぶプログラミング", author: "林 大輔", course: "プログラミング基礎", professor: "鈴木先生", category: "情報技術", condition: "新品同様", price: 800, meetPlace: "1階エントランス", description: "ほとんど使わずに単位が取れたので、きれいです。サンプルコードは授業ページからダウンロードできます。", seller: { nickname: "こーど", grade: "3年", rating: 5.0, trades: 3 }, postedAt: "1時間前", color: "#2e7d5b", status: "open" },
  { id: "3", title: "国際関係論のきほん", author: "中村 浩", course: "国際関係論", professor: "伊藤先生", category: "国際・社会", condition: "書き込み多め", price: 0, meetPlace: "学生ラウンジ", description: "書き込みがかなりありますが、そのぶん要点が分かりやすいと思います。無料でお譲りします！", seller: { nickname: "こくさい", grade: "4年", rating: 4.8, trades: 12 }, postedAt: "3時間前", color: "#b3541e", status: "open" },
  { id: "4", title: "データベース入門", author: "小林 由美", course: "データベース", professor: "渡辺先生", category: "情報技術", condition: "書き込み少し", price: 500, meetPlace: "図書室前", description: "SQL の演習で使いました。章末問題の答えをメモしてあります。", seller: { nickname: "えすきゅーえる", grade: "2年", rating: 4.7, trades: 5 }, postedAt: "5時間前", color: "#6a3d9a", status: "reserved" },
  { id: "5", title: "知的財産法講義", author: "加藤 正", course: "知的財産法", professor: "山田先生", category: "法・政策", condition: "新品同様", price: 1500, meetPlace: "1階ラウンジ", description: "授業の指定教科書です。カバーに少しスレがありますが、中はきれいです。", seller: { nickname: "ちざい", grade: "3年", rating: 4.9, trades: 9 }, postedAt: "昨日", color: "#7a1f2b", status: "open" },
  { id: "6", title: "統計学のきほん", author: "吉田 恵", course: "統計学", professor: "松本先生", category: "数理・教養", condition: "書き込み少し", price: 600, meetPlace: "1階エントランス", description: "Excel を使った演習が多い授業で使いました。付箋は外してあります。", seller: { nickname: "とうけい", grade: "2年", rating: 4.6, trades: 2 }, postedAt: "昨日", color: "#0e6b8a", status: "open" },
  { id: "7", title: "メディアと社会", author: "井上 真理", course: "メディア論", professor: "木村先生", category: "国際・社会", condition: "新品同様", price: 1000, meetPlace: "学生ラウンジ", description: "1年の必修で使いました。ほぼ未使用です。", seller: { nickname: "めでぃあ", grade: "1年", rating: 5.0, trades: 1 }, postedAt: "2日前", color: "#a0476f", status: "open" },
  { id: "8", title: "ネットワークのしくみ", author: "高橋 誠", course: "情報ネットワーク", professor: "清水先生", category: "情報技術", condition: "書き込み少し", price: 900, meetPlace: "図書室前", description: "最初の数章にメモがあります。図が多くて分かりやすい本です。", seller: { nickname: "ねっと", grade: "3年", rating: 4.8, trades: 6 }, postedAt: "3日前", color: "#3d5a1f", status: "sold" },
  { id: "9", title: "線形代数 ベーシック", author: "森 さやか", course: "情報数学", professor: "池田先生", category: "数理・教養", condition: "書き込み多め", price: 300, meetPlace: "1階ラウンジ", description: "レポート課題用に書き込みが多めです。安くお譲りします。", seller: { nickname: "すうがく", grade: "4年", rating: 4.5, trades: 4 }, postedAt: "4日前", color: "#c27c0e", status: "open" },
  { id: "10", title: "English for Academic Purposes", author: "R. Smith", course: "Academic English", professor: "Brown先生", category: "英語・語学", condition: "新品同様", price: 0, meetPlace: "1階エントランス", description: "クラス変更で使わなくなりました。無料でどうぞ。", seller: { nickname: "えいご", grade: "1年", rating: 4.9, trades: 2 }, postedAt: "5日前", color: "#24476b", status: "open" },
];

export function findListing(id: string) {
  return SAMPLE_LISTINGS.find((l) => l.id === id);
}

export function searchListings(q?: string, category?: string) {
  const query = (q ?? "").trim().toLowerCase();
  return SAMPLE_LISTINGS.filter((l) => {
    if (category && l.category !== category) return false;
    if (!query) return true;
    return [l.title, l.author, l.course, l.professor].some((v) => v.toLowerCase().includes(query));
  });
}

export function formatPrice(price: number) {
  return price === 0 ? "無料" : `¥${price.toLocaleString("ja-JP")}`;
}
