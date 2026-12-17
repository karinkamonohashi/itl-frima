import Link from "next/link";
import { Suspense } from "react";
import BookCover from "@/components/BookCover";
import LoginPrompt from "@/components/LoginPrompt";
import { coverColor, formatPrice, getCurrentUserId, timeAgo } from "@/lib/listings";
import { isActive, listMyTrades, statusLabel } from "@/lib/trades";

async function TradeList() {
  const userId = await getCurrentUserId();
  if (!userId) return <LoginPrompt message="やりとりを見るには、大学アカウントでログインしてください。" />;

  let trades: Awaited<ReturnType<typeof listMyTrades>>;
  try {
    trades = await listMyTrades();
  } catch (e) {
    console.error("listMyTrades failed", e);
    return (
      <p className="mt-6 rounded-lg bg-red-100 p-4 text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
        やりとりを読み込めませんでした。データベースの準備（docs/SETUP_DATABASE.md の 0002）が済んでいるか確認してください。
      </p>
    );
  }

  const active = trades.filter((t) => isActive(t.status));
  const done = trades.filter((t) => !isActive(t.status));

  const section = (title: string, items: typeof trades) => (
    <section className="mt-6">
      <h2 className="text-sm font-bold text-zinc-500">
        {title}（{items.length}）
      </h2>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-zinc-500">ありません</p>
      ) : (
        <ul className="mt-1 divide-y divide-zinc-200 dark:divide-zinc-800">
          {items.map((t) => {
            const iAmBuyer = t.buyer_id === userId;
            const needsMe =
              (t.status === "requested" && !iAmBuyer) ||
              (t.status === "accepted" && !(iAmBuyer ? t.buyer_done : t.seller_done));
            const other = (iAmBuyer ? t.seller?.nickname : t.buyer?.nickname) || "iTL の学生";
            return (
              <li key={t.id}>
                <Link href={`/trades/${t.id}`} className="flex gap-3 py-3">
                  <div className="w-12 shrink-0">
                    <BookCover title="" color={coverColor(t.listing_id)} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-zinc-100 px-1.5 text-xs dark:bg-zinc-800">{iAmBuyer ? "買う" : "売る"}</span>
                      <span className="truncate text-xs font-bold text-emerald-700 dark:text-emerald-400">{statusLabel(t, iAmBuyer)}</span>
                      <span className="ml-auto shrink-0 text-xs text-zinc-500">{timeAgo(t.lastMessage?.created_at ?? t.updated_at)}</span>
                    </div>
                    <p className="mt-0.5 truncate text-sm font-medium">
                      {t.listing?.title ?? "（取り消された出品）"}
                      {t.listing && `（${formatPrice(t.listing.price)}）`}
                    </p>
                    <p className={`truncate text-sm ${needsMe ? "font-bold" : "text-zinc-500"}`}>
                      {t.lastMessage ? t.lastMessage.body : `相手：${other}`}
                    </p>
                  </div>
                  {needsMe && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-600" aria-label="対応が必要" />}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );

  if (trades.length === 0) {
    return (
      <p className="mt-6 rounded-lg bg-zinc-100 p-6 text-center text-sm text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
        まだやりとりはありません。欲しい教科書の「欲しい！」を押すと、ここに出ます。
      </p>
    );
  }

  return (
    <>
      {section("進行中", active)}
      {section("終わった取引", done)}
    </>
  );
}

export default function TradesPage() {
  return (
    <main className="pb-8">
      <h1 className="mt-4 text-xl font-bold">やりとり</h1>
      <Suspense fallback={<div className="h-60" />}>
        <TradeList />
      </Suspense>
    </main>
  );
}
