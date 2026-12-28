import { photoUrl } from "@/lib/photos";

// 表紙。写真があれば写真、なければ色付きの「本の表紙」を描く
export default function BookCover({
  title,
  color,
  size = "md",
  photo,
  shape = "book",
}: {
  title: string;
  color: string;
  size?: "md" | "lg";
  photo?: string | null; // Storage のパス
  shape?: "book" | "square"; // square は一覧用（メルカリと同じ正方形）
}) {
  // 大きい表紙（出品詳細）は、台の上に置いた本のように影を濃くする
  const box =
    shape === "square" ? "aspect-square rounded-lg" : `aspect-[3/4] rounded-md ${size === "lg" ? "shadow-xl shadow-black/25" : "shadow-sm"}`;
  if (photo) {
    return (
      <div className={`relative w-full overflow-hidden bg-zinc-200 dark:bg-zinc-800 ${box}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- 画像変換の無料枠を使わないよう、そのまま表示 */}
        <img src={photoUrl(photo)} alt={title} loading="lazy" decoding="async" className="h-full w-full object-cover" />
        {/* 白っぽい写真でも、背景との境目が分かるように、うすい線でふちどる */}
        <span className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-black/5 dark:ring-white/10" />
      </div>
    );
  }
  return (
    <div className={`relative flex w-full items-center overflow-hidden ${box}`} style={{ background: color }}>
      {/* 光が当たったような、うすいグラデーション（のっぺりした色の板に見えないように） */}
      <div className="absolute inset-0 bg-linear-to-br from-white/15 via-transparent to-black/15" />
      <div className="absolute inset-y-0 left-0 w-[8%] bg-black/20" />
      <div className="absolute inset-y-0 left-[8%] w-px bg-white/15" />
      <p
        className={`relative line-clamp-3 px-[14%] font-bold leading-snug text-white ${
          size === "lg" ? "text-2xl" : "text-sm"
        }`}
      >
        {title}
      </p>
      <div className="absolute bottom-[10%] left-[14%] right-[14%] h-px bg-white/40" />
    </div>
  );
}
