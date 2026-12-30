import Link from "next/link";
import CloseButton from "@/app/wanted/CloseButton";
import { sellHref, type WantedPost } from "@/lib/wanted";
import { timeAgo, type Dict, type Lang } from "@/lib/i18n";

// 「探しています」の1枚。ほかの人のものには「持っています」（出品画面へ）、自分のものには「見つかった」。
// 出品のカードと見分けるため、ボタンは山吹色。compact はホームの帯の中用で、背を低くして名前を省く
export default function WantedCard({ w, userId, t, lang, compact = false }: { w: WantedPost; userId: string; t: Dict; lang: Lang; compact?: boolean }) {
  const mine = w.author_id === userId;
  const name = mine ? t.wanted.mine : w.author?.nickname || t.common.someStudent;
  const color = compact ? "bg-white dark:bg-[#2c2415]" : "bg-surface ring-1 ring-zinc-200 dark:ring-zinc-800";
  return (
    <div className={`flex w-full min-w-0 flex-col break-words rounded-xl p-4 text-foreground ${color}`}>
      {/* 上の小さい行：ホームは授業名、一覧は名前。右に時間 */}
      <p className="flex gap-2 text-xs text-zinc-600 dark:text-zinc-400">
        <span className="min-w-0 truncate">{compact ? (mine ? name : w.title && w.course) : name}</span>
        <span className="ml-auto shrink-0">{timeAgo(w.created_at, lang)}</span>
      </p>
      {/* 教科書名があれば大きく。授業名だけなら、それを大きく（同じ名前を2回出さない） */}
      <p className={`mt-1 font-bold ${compact ? "line-clamp-2" : "line-clamp-3"}`}>{w.title || w.course}</p>
      {!compact && w.title && w.course && <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">{w.course}</p>}
      {w.note && <p className={`mt-1 text-zinc-600 dark:text-zinc-400 ${compact ? "line-clamp-1 text-xs" : "text-sm"}`}>{w.note}</p>}
      <div className="mt-3 flex-1 content-end">
        {mine ? (
          <CloseButton id={w.id} />
        ) : (
          <Link
            href={sellHref(w)}
            className="flex h-10 items-center justify-center rounded-full bg-accent-400 px-4 text-sm font-semibold text-zinc-950"
          >
            {t.wanted.have}
          </Link>
        )}
      </div>
    </div>
  );
}
