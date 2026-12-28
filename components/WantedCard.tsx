import Link from "next/link";
import CloseButton from "@/app/wanted/CloseButton";
import { sellHref, type WantedPost } from "@/lib/wanted";
import { timeAgo, type Dict, type Lang } from "@/lib/i18n";

// 「探しています」の1枚。ほかの人のものには「この教科書を出品する」、自分のものには「見つかった」
export default function WantedCard({ w, userId, t, lang, compact = false }: { w: WantedPost; userId: string; t: Dict; lang: Lang; compact?: boolean }) {
  const mine = w.author_id === userId;
  const name = mine ? t.wanted.mine : w.author?.nickname || t.common.someStudent;
  return (
    <div className={`flex flex-col rounded-2xl bg-surface shadow-sm ring-1 ring-zinc-200 dark:ring-zinc-800 ${compact ? "w-60 shrink-0 snap-start p-3.5" : "p-4"}`}>
      {/* 教科書名があれば大きく、授業名は上に小さく。授業名だけなら、それを大きく（同じ名前を2回出さない） */}
      {/* 虫めがねの印と、小さい文字（授業名。なければ「探しています」） */}
      <p className="mb-1.5 flex min-w-0 items-center gap-1.5 text-xs text-zinc-500">
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-4-4" />
        </svg>
        <span className="truncate">{w.title && w.course ? w.course : t.wanted.title}</span>
      </p>
      <p className="line-clamp-2 font-bold leading-snug">{w.title || w.course}</p>
      {w.note && <p className={`mt-1 text-sm text-zinc-600 dark:text-zinc-400 ${compact ? "line-clamp-1" : ""}`}>{w.note}</p>}
      <p className="mt-2.5 flex gap-2 text-xs text-zinc-500">
        <span className="min-w-0 truncate">{name}</span>
        <span className="ml-auto shrink-0">{timeAgo(w.created_at, lang)}</span>
      </p>
      <div className={`flex-1 content-end ${compact ? "mt-2.5" : "mt-3"}`}>
        {mine ? (
          <CloseButton id={w.id} />
        ) : (
          <Link
            href={sellHref(w)}
            className="tap flex h-10 items-center justify-center rounded-full bg-brand-700 px-4 text-sm font-bold text-white transition active:scale-[0.98] dark:bg-brand-400 dark:text-brand-950"
          >
            {t.wanted.sell}
          </Link>
        )}
      </div>
    </div>
  );
}
