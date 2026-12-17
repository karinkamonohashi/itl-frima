import Link from "next/link";
import BookCover from "@/components/BookCover";
import { SAMPLE_LISTINGS, formatPrice } from "@/lib/sample-listings";

// 取引の一覧（サンプル）。あとで transactions テーブルから読む
const TRADES = [
  { listing: SAMPLE_LISTINGS[3], role: "買う", status: "承認されました", last: "明日の12:20に図書館前でどうですか？", time: "10分前", unread: true },
  { listing: SAMPLE_LISTINGS[1], role: "買う", status: "承認待ち", last: "リクエストを送りました", time: "1時間前", unread: false },
  { listing: SAMPLE_LISTINGS[7], role: "売る", status: "取引完了", last: "ありがとうございました！", time: "3日前", unread: false },
];

export default function TradesPage() {
  return (
    <main className="pb-8">
      <h1 className="mt-4 text-xl font-bold">やりとり</h1>
      <p className="mt-1 text-xs text-zinc-500">※ この画面はまだサンプル表示です。「欲しい」リクエストとチャットは次のアップデートで作ります。</p>
      <ul className="mt-4 divide-y divide-zinc-200 dark:divide-zinc-800">
        {TRADES.map((t) => (
          <li key={t.listing.id}>
            <Link href={`/listings/${t.listing.id}`} className="flex gap-3 py-3">
              <div className="w-12 shrink-0">
                <BookCover title="" color={t.listing.color} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-zinc-100 px-1.5 text-xs dark:bg-zinc-800">{t.role}</span>
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">{t.status}</span>
                  <span className="ml-auto shrink-0 text-xs text-zinc-500">{t.time}</span>
                </div>
                <p className="mt-0.5 truncate text-sm font-medium">
                  {t.listing.title}（{formatPrice(t.listing.price)}）
                </p>
                <p className={`truncate text-sm ${t.unread ? "font-bold" : "text-zinc-500"}`}>{t.last}</p>
              </div>
              {t.unread && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-600" />}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
