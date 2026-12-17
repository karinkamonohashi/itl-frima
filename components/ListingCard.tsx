import Link from "next/link";
import BookCover from "./BookCover";
import LikeButton from "./LikeButton";
import { coverColor, isNew, type Listing } from "@/lib/listings";
import { getT } from "@/lib/i18n-server";

// 一覧の1冊ぶん。表紙の上に「値段」「NEW／取引中」「ハート」をのせる。
// liked を渡さなければハートは出さない（自分の出品一覧など）
// likeCount はいいねの数。liked がない（ハートを押せない）ときは、数だけ表示する
export default async function ListingCard({ l, liked, likeCount = 0 }: { l: Listing; liked?: boolean; likeCount?: number }) {
  const t = await getT();
  const ribbon = l.status === "open" ? null : t.labels.status[l.status];
  const href = `/listings/${l.id}`;
  return (
    <div className="group">
      {/* 表紙。リンクを全面に敷き、その上にハートだけ別のボタンとして重ねる（a の中に button は入れられないため） */}
      <div className="relative">
        <div className={ribbon ? "opacity-60" : ""}>
          <BookCover title={l.title} color={coverColor(l.id)} photo={l.photos?.[0]} />
        </div>
        {/* 値段の札：メルカリと同じく ¥12px＋数字14px。黒はほんのり透かす（白い表紙の上でも白文字のコントラスト 4.5 以上を保つ 60%） */}
        <span
          className={`pointer-events-none absolute bottom-2 left-2 flex h-6 items-baseline gap-px rounded-full px-2 font-semibold leading-6 ${
            l.price === 0 ? "bg-accent-400 text-accent-900" : "bg-black/60 text-white backdrop-blur-sm"
          }`}
        >
          {l.price === 0 ? (
            <span className="text-xs">{t.common.free}</span>
          ) : (
            <>
              <span className="text-xs">¥</span>
              <span className="text-[14px] tabular-nums">{l.price.toLocaleString()}</span>
            </>
          )}
        </span>
        {ribbon ? (
          <span className="pointer-events-none absolute left-0 top-0 rounded-br-md rounded-tl-md bg-zinc-900/90 px-2 py-1 text-xs font-bold text-white">
            {ribbon}
          </span>
        ) : (
          isNew(l.created_at) && (
            <span className="pointer-events-none absolute left-0 top-0 rounded-br-md rounded-tl-md bg-accent-400 px-1.5 py-0.5 text-xs font-black tracking-wide text-accent-900">
              NEW
            </span>
          )
        )}
        <Link href={href} aria-label={l.title} className="absolute inset-0 rounded-md" />
        {liked !== undefined ? (
          <div className="absolute bottom-1 right-2">
            <LikeButton listingId={l.id} initialLiked={liked} initialCount={likeCount} />
          </div>
        ) : (
          likeCount > 0 && (
            // 自分の出品など、自分では押していない本の数は白いハートで
            <span className="pointer-events-none absolute bottom-1 right-2 flex h-8 items-center gap-0.5 rounded-full bg-black/60 px-2 text-xs font-semibold text-white backdrop-blur-sm">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
                <path d="M12 20s-7-4.4-9-8.6C1.6 8.4 3.4 5 6.8 5c2 0 3.4 1.1 4.2 2.4.8-1.3 2.2-2.4 4.2-2.4 3.4 0 5.2 3.4 3.8 6.4-2 4.2-9 8.6-9 8.6z" />
              </svg>
              <span className="tabular-nums">{likeCount}</span>
              <span className="sr-only">{t.card.likedBy}</span>
            </span>
          )
        )}
      </div>
      <Link href={href} className="block">
        {/* 授業名で探す人が多いので、授業名を大きく・教科書名を小さく */}
        <p className="mt-1.5 line-clamp-2 text-sm font-semibold leading-snug group-hover:underline">
          {l.book_role === "required" && (
            <span className="mr-1 inline-block rounded bg-brand-100 px-1 align-[1px] text-xs font-bold text-brand-800 dark:bg-brand-900/60 dark:text-brand-200">{t.card.required}</span>
          )}
          {l.course ?? l.title}
        </p>
        <p className="truncate text-xs text-zinc-500">
          {l.course ? [l.title, l.professor].filter(Boolean).join(t.card.sep) : l.professor ?? ""}
        </p>
      </Link>
    </div>
  );
}
