import Link from "next/link";
import BookCover from "./BookCover";
import LikeButton, { HeartIcon } from "./LikeButton";
import { coverColor, isNew, type Listing } from "@/lib/listings";
import { getT } from "@/lib/i18n-server";

// 一覧の並べ方（ホーム・いいね・マイページ・読み込み中で共通）。
// スマホではメルカリと同じく、画面の端までタイルを敷き詰めて、すき間は 2px だけ
export const LISTING_GRID =
  "-mx-4 grid grid-cols-3 gap-x-0.5 gap-y-3 sm:mx-0 sm:grid-cols-4 sm:gap-x-2 sm:gap-y-5 md:grid-cols-5 md:gap-x-6 md:gap-y-8 2xl:grid-cols-6";

// 左上の三角の札の色。SOLD は赤、NEW は青、取引中は「今は買えない」のでグレー
const CORNER = {
  sold: "bg-sold",
  new: "bg-blue-600",
  reserved: "bg-zinc-600",
  hidden: "bg-zinc-600",
} as const;

// 左上の三角の札（メルカリの SOLD と同じ形）。文字は斜めに
function Corner({ text, color }: { text: string; color: string }) {
  return (
    <span className="pointer-events-none absolute left-0 top-0 aspect-square w-[44%] overflow-hidden rounded-tl-lg">
      <span className={`absolute inset-0 [clip-path:polygon(0_0,100%_0,0_100%)] ${color}`} />
      <span className="absolute left-[30%] top-[30%] -translate-x-1/2 -translate-y-1/2 -rotate-45 whitespace-nowrap text-[10px] font-bold leading-none tracking-wide text-white md:text-xs">
        {text}
      </span>
    </span>
  );
}

// 一覧の1冊ぶん。正方形の表紙の上に、左上に SOLD／NEW／取引中の三角、右上にハート、左下に値段をのせる。
// liked を渡さなければハートは押せない（自分の出品など）。そのときは数だけ出す
export default async function ListingCard({ l, liked, likeCount = 0 }: { l: Listing; liked?: boolean; likeCount?: number }) {
  const t = await getT();
  const href = `/listings/${l.id}`;
  const corner =
    l.status === "sold"
      ? { text: t.labels.status.sold, color: CORNER.sold }
      : l.status === "reserved" || l.status === "hidden"
        ? { text: t.labels.status[l.status], color: CORNER[l.status] }
        : isNew(l.created_at)
          ? { text: "NEW", color: CORNER.new }
          : null;
  return (
    <div className="group">
      {/* 表紙。リンクを全面に敷き、その上にハートだけ別のボタンとして重ねる（a の中に button は入れられないため） */}
      <div className="relative">
        <BookCover title={l.title} color={coverColor(l.id)} photo={l.photos?.[0]} shape="square" isBook={!!l.course} />
        {/* 値段の札：メルカリと同じく左下に、黒の半透明の丸い札。¥ は小さく、数字は太く。
            文字は札の上下まん中に置く（「無料」も値段も同じ高さに見えるように）。
            黒は 55%：真っ白な写真の上でも、白い文字のコントラストが 4.5 以上のぎりぎりまで透かす。
            パソコン（md 以上）はメルカリの PC 版と同じ寸法：札 32px・数字 20px・¥ 17px・左右の余白 12px */}
        <span className="pointer-events-none absolute bottom-1.5 left-1 flex h-6 items-center rounded-full bg-black/55 px-2 font-bold leading-none text-white backdrop-blur-sm md:bottom-1 md:h-8 md:px-3">
          {l.price === 0 ? (
            <span className="text-xs leading-none md:text-base">{t.common.free}</span>
          ) : (
            <span className="flex items-baseline gap-px">
              <span className="text-[11px] leading-none md:text-[17px]">¥</span>
              <span className="text-[15px] leading-none tabular-nums md:text-xl">{l.price.toLocaleString()}</span>
            </span>
          )}
        </span>
        {corner && <Corner text={corner.text} color={corner.color} />}
        {/* マウスをのせたら、写真ごと少し暗くする（メルカリのパソコン版と同じ）。指で触る画面では出ない */}
        <Link href={href} data-guide={liked !== undefined && l.status === "open" ? "card" : undefined} aria-label={l.title} className="absolute inset-0 rounded-lg transition-colors duration-150 group-hover:bg-black/25" />
        <div className="absolute right-0 top-0">
          {liked !== undefined ? (
            <LikeButton listingId={l.id} initialLiked={liked} initialCount={likeCount} />
          ) : (
            likeCount > 0 && (
              // 自分の出品など、押せないときは数だけ
              <span className="pointer-events-none flex h-9 items-center gap-0.5 px-1.5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]">
                <HeartIcon filled={false} />
                <span className="text-xs font-bold tabular-nums md:text-sm">{likeCount}</span>
                <span className="sr-only">{t.card.likedBy}</span>
              </span>
            )
          )}
        </div>
      </div>
      <Link href={href} className="block px-1 transition-opacity duration-150 group-hover:opacity-60 sm:px-0">
        {/* 授業名で探す人が多いので、授業名を大きく・教科書名を小さく */}
        <p className="mt-1.5 line-clamp-2 text-sm font-semibold leading-snug md:mt-2 md:text-[15px]">
          {l.book_role === "required" && (
            <span className="mr-1 inline-block rounded bg-brand-100 px-1 align-[1px] text-xs font-bold text-brand-800 dark:bg-brand-900/60 dark:text-brand-200">{t.card.required}</span>
          )}
          {l.course ?? l.title}
        </p>
        <p className="truncate text-xs text-zinc-500 md:mt-0.5 md:text-[13px]">
          {l.course ? [l.title, l.professor].filter(Boolean).join(t.card.sep) : l.professor ?? ""}
        </p>
      </Link>
    </div>
  );
}
