import Link from "next/link";
import CloseButton from "@/app/wanted/CloseButton";
import { sellHref, type WantedPost } from "@/lib/wanted";
import { timeAgo, type Dict, type Lang } from "@/lib/i18n";

// 「探しています」の1枚。ほかの人のものには「この教科書を出品する」、自分のものには「見つかった」
export default function WantedCard({ w, userId, t, lang, compact = false }: { w: WantedPost; userId: string; t: Dict; lang: Lang; compact?: boolean }) {
  const mine = w.author_id === userId;
  const name = mine ? t.wanted.mine : w.author?.nickname || t.common.someStudent;
  return (
    <div className={`flex flex-col break-words rounded-xl bg-surface p-4 ring-1 ring-zinc-200 dark:ring-zinc-800 ${compact ? "w-64 shrink-0" : ""}`}>
      {/* 教科書名があれば大きく、授業名は上に小さく。授業名だけなら、それを大きく（同じ名前を2回出さない） */}
      {w.title && w.course && <p className="text-xs text-zinc-500">{w.course}</p>}
      <p className="mt-0.5 line-clamp-2 font-bold">{w.title || w.course}</p>
      {w.note && <p className={`mt-1 text-sm text-zinc-600 dark:text-zinc-400 ${compact ? "line-clamp-1" : ""}`}>{w.note}</p>}
      <p className="mt-2 flex gap-2 text-xs text-zinc-500">
        <span className="min-w-0 truncate">{name}</span>
        <span className="ml-auto shrink-0">{timeAgo(w.created_at, lang)}</span>
      </p>
      <div className="mt-3 flex-1 content-end">
        {mine ? (
          <CloseButton id={w.id} />
        ) : (
          <Link
            href={sellHref(w)}
            className="flex h-9 items-center justify-center rounded-full bg-brand-700 px-4 text-sm font-semibold text-white dark:bg-brand-500 dark:text-zinc-950"
          >
            {t.wanted.sell}
          </Link>
        )}
      </div>
    </div>
  );
}
