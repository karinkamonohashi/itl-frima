import { photoUrl } from "@/lib/photos";

// 表紙。写真があれば写真、なければ色付きの「本の表紙」を描く
export default function BookCover({
  title,
  color,
  size = "md",
  photo,
  shape = "book",
  isBook = true,
}: {
  title: string;
  color: string;
  size?: "md" | "lg";
  photo?: string | null; // Storage のパス
  shape?: "book" | "square"; // square は一覧用（メルカリと同じ正方形）
  isBook?: boolean; // 教科書ではない物は false。本の背と線を描かず、色と品名だけにする
}) {
  const box = shape === "square" ? "aspect-square rounded-lg" : "aspect-[3/4] rounded-md shadow-sm";
  if (photo) {
    return (
      <div className={`relative w-full overflow-hidden bg-zinc-200 dark:bg-zinc-800 ${box}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- 画像変換の無料枠を使わないよう、そのまま表示 */}
        <img src={photoUrl(photo)} alt={title} loading="lazy" decoding="async" className="h-full w-full object-cover" />
      </div>
    );
  }
  return (
    <div className={`relative flex w-full items-center overflow-hidden ${box}`} style={{ background: color }}>
      {isBook && <div className="absolute inset-y-0 left-0 w-[8%] bg-black/20" />}
      <p
        className={`relative line-clamp-3 px-[14%] font-bold leading-snug text-white ${
          size === "lg" ? "text-2xl" : "text-sm"
        }`}
      >
        {title}
      </p>
      {isBook && <div className="absolute bottom-[10%] left-[14%] right-[14%] h-px bg-white/40" />}
    </div>
  );
}
