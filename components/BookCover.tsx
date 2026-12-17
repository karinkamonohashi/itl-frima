import { photoUrl } from "@/lib/photos";

// 表紙。写真があれば写真、なければ色付きの「本の表紙」を描く
export default function BookCover({
  title,
  color,
  size = "md",
  photo,
}: {
  title: string;
  color: string;
  size?: "md" | "lg";
  photo?: string | null; // Storage のパス
}) {
  if (photo) {
    return (
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-md bg-zinc-200 shadow-sm dark:bg-zinc-800">
        {/* eslint-disable-next-line @next/next/no-img-element -- 画像変換の無料枠を使わないよう、そのまま表示 */}
        <img src={photoUrl(photo)} alt={title} loading="lazy" decoding="async" className="h-full w-full object-cover" />
      </div>
    );
  }
  return (
    <div
      className="relative flex aspect-[3/4] w-full items-center overflow-hidden rounded-md shadow-sm"
      style={{ background: color }}
    >
      <div className="absolute inset-y-0 left-0 w-[8%] bg-black/20" />
      <p
        className={`relative px-[14%] font-bold leading-snug text-white ${
          size === "lg" ? "text-2xl" : "text-sm"
        }`}
      >
        {title}
      </p>
      <div className="absolute bottom-[10%] left-[14%] right-[14%] h-px bg-white/40" />
    </div>
  );
}
