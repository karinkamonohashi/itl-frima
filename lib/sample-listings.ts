// 画面づくり用のサンプル出品（架空のデータ）。
// あとで Supabase の listings テーブルから読み込む形に置き換える。

export type Condition = "新品同様" | "書き込み少し" | "書き込み多め";

export type Listing = {
  id: string;
  title: string;
  author: string;
  course: string; // 授業名
  professor: string; // 先生名
  faculty: string; // 学部
  condition: Condition;
  price: number; // 0 なら無料
  meetPlace: string; // 受け渡し場所
  description: string;
  seller: { nickname: string; grade: string; rating: number; trades: number };
  postedAt: string; // 表示用（例：「2時間前」）
  color: string; // 表紙の色（写真の代わり）
  status: "open" | "reserved" | "sold";
};

export const FACULTIES = ["法学部", "経済学部", "商学部", "理工学部", "文学部", "総合政策学部"];

export const SAMPLE_LISTINGS: Listing[] = [
  { id: "1", title: "民法総則 第3版", author: "山本 健一", course: "民法I（総則）", professor: "佐藤先生", faculty: "法学部", condition: "書き込み少し", price: 1200, meetPlace: "図書館前", description: "1年前期で使いました。重要なところに蛍光ペンで線を引いています。書き込みは数ページだけです。", seller: { nickname: "ほうがく太郎", grade: "2年", rating: 4.9, trades: 7 }, postedAt: "12分前", color: "#1f4e79", status: "open" },
  { id: "2", title: "はじめての線形代数", author: "高橋 誠", course: "線形代数学", professor: "鈴木先生", faculty: "理工学部", condition: "新品同様", price: 800, meetPlace: "生協前", description: "ほとんど使わずに単位が取れたので、きれいです。演習問題の解答冊子も付けます。", seller: { nickname: "りこう", grade: "3年", rating: 5.0, trades: 3 }, postedAt: "1時間前", color: "#2e7d5b", status: "open" },
  { id: "3", title: "ミクロ経済学入門", author: "中村 浩", course: "ミクロ経済学", professor: "伊藤先生", faculty: "経済学部", condition: "書き込み多め", price: 0, meetPlace: "学食横", description: "書き込みがかなりありますが、そのぶん要点が分かりやすいと思います。無料でお譲りします！", seller: { nickname: "けいざい好き", grade: "4年", rating: 4.8, trades: 12 }, postedAt: "3時間前", color: "#b3541e", status: "open" },
  { id: "4", title: "簿記3級 合格テキスト", author: "小林 由美", course: "簿記原理", professor: "渡辺先生", faculty: "商学部", condition: "書き込み少し", price: 500, meetPlace: "図書館前", description: "簿記原理の授業と検定対策に使いました。問題集は別に持っているので付きません。", seller: { nickname: "しょうがく", grade: "2年", rating: 4.7, trades: 5 }, postedAt: "5時間前", color: "#6a3d9a", status: "reserved" },
  { id: "5", title: "日本国憲法講義", author: "加藤 正", course: "憲法I", professor: "山田先生", faculty: "法学部", condition: "新品同様", price: 1500, meetPlace: "法学部棟ロビー", description: "授業の指定教科書です。カバーに少しスレがありますが、中はきれいです。", seller: { nickname: "けんぽう", grade: "3年", rating: 4.9, trades: 9 }, postedAt: "昨日", color: "#7a1f2b", status: "open" },
  { id: "6", title: "統計学のきほん", author: "吉田 恵", course: "統計学", professor: "松本先生", faculty: "総合政策学部", condition: "書き込み少し", price: 600, meetPlace: "生協前", description: "Excel を使った演習が多い授業で使いました。付箋は外してあります。", seller: { nickname: "そうせい", grade: "2年", rating: 4.6, trades: 2 }, postedAt: "昨日", color: "#0e6b8a", status: "open" },
  { id: "7", title: "心理学概論", author: "井上 真理", course: "心理学概論", professor: "木村先生", faculty: "文学部", condition: "新品同様", price: 1000, meetPlace: "図書館前", description: "教養科目で使いました。ほぼ未使用です。", seller: { nickname: "ぶんがく", grade: "1年", rating: 5.0, trades: 1 }, postedAt: "2日前", color: "#a0476f", status: "open" },
  { id: "8", title: "Python プログラミング入門", author: "林 大輔", course: "プログラミング演習", professor: "清水先生", faculty: "理工学部", condition: "書き込み少し", price: 900, meetPlace: "理工学部棟1階", description: "最初の数章にメモがあります。サンプルコードは授業ページからダウンロードできます。", seller: { nickname: "こーど", grade: "3年", rating: 4.8, trades: 6 }, postedAt: "3日前", color: "#3d5a1f", status: "sold" },
  { id: "9", title: "マーケティング論", author: "森 さやか", course: "マーケティング論", professor: "池田先生", faculty: "商学部", condition: "書き込み多め", price: 300, meetPlace: "学食横", description: "レポート課題用に書き込みが多めです。安くお譲りします。", seller: { nickname: "まーけ", grade: "4年", rating: 4.5, trades: 4 }, postedAt: "4日前", color: "#c27c0e", status: "open" },
  { id: "10", title: "English for Academic Purposes", author: "R. Smith", course: "英語リーディング", professor: "Brown先生", faculty: "文学部", condition: "新品同様", price: 0, meetPlace: "生協前", description: "クラス変更で使わなくなりました。無料でどうぞ。", seller: { nickname: "えいご", grade: "1年", rating: 4.9, trades: 2 }, postedAt: "5日前", color: "#24476b", status: "open" },
];

export function findListing(id: string) {
  return SAMPLE_LISTINGS.find((l) => l.id === id);
}

export function searchListings(q?: string, faculty?: string) {
  const query = (q ?? "").trim().toLowerCase();
  return SAMPLE_LISTINGS.filter((l) => {
    if (faculty && l.faculty !== faculty) return false;
    if (!query) return true;
    return [l.title, l.author, l.course, l.professor].some((v) => v.toLowerCase().includes(query));
  });
}

export function formatPrice(price: number) {
  return price === 0 ? "無料" : `¥${price.toLocaleString("ja-JP")}`;
}
