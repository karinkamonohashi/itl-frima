import Link from "next/link";
import { ListSkeleton } from "@/components/Skeleton";
import { Suspense } from "react";
import BookCover from "@/components/BookCover";
import LoginPrompt from "@/components/LoginPrompt";
import { coverColor, formatPrice, getCurrentUserId, timeAgo } from "@/lib/listings";
import { isActive, listMyTrades, needsMyAction, statusLabel } from "@/lib/trades";
import { getLang } from "@/lib/i18n-server";
import { dict, messageText } from "@/lib/i18n";

async function TradeList() {
  const [userId, lang] = await Promise.all([getCurrentUserId(), getLang()]);
  if (!userId) return <LoginPrompt kind="trades" />;
  const d = dict(lang);

  let trades: Awaited<ReturnType<typeof listMyTrades>>;
  try {
    trades = await listMyTrades();
  } catch (e) {
    console.error("listMyTrades failed", e);
    return (
      <p className="mt-6 rounded-lg bg-red-100 p-4 text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
        {d.trades.loadFailed}
      </p>
    );
  }

  const active = trades.filter((t) => isActive(t.status));
  const done = trades.filter((t) => !isActive(t.status));

  const section = (title: string, items: typeof trades) => (
    <section className="mt-6">
      <h2 className="text-sm font-bold text-zinc-500">
        {title} ({items.length})
      </h2>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-zinc-500">{d.trades.none}</p>
      ) : (
        <ul className="mt-1 divide-y divide-zinc-200 dark:divide-zinc-800">
          {items.map((t) => {
            const iAmBuyer = t.buyer_id === userId;
            const needsMe = needsMyAction(t, userId);
            const other = (iAmBuyer ? t.seller?.nickname : t.buyer?.nickname) || d.common.someStudent;
            return (
              <li key={t.id}>
                <Link href={`/trades/${t.id}`} data-guide={t.status === "requested" && !iAmBuyer ? "request-row" : undefined} className="flex gap-3 py-3">
                  <div className="w-12 shrink-0">
                    <BookCover title="" color={coverColor(t.listing_id)} photo={t.listing?.photos?.[0]} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-zinc-100 px-1.5 text-xs dark:bg-zinc-800">{iAmBuyer ? d.trades.buying : d.trades.selling}</span>
                      <span className="truncate text-xs font-bold text-brand-700 dark:text-brand-400">{statusLabel(t, iAmBuyer, d)}</span>
                      <span className="ml-auto shrink-0 text-xs text-zinc-500">{timeAgo(t.lastMessage?.created_at ?? t.updated_at, lang)}</span>
                    </div>
                    <p className="mt-0.5 truncate text-sm font-medium">
                      {t.listing?.title ?? d.trades.removedListing}
                      {t.listing && (lang === "en" ? ` (${formatPrice(t.listing.price, lang)})` : `（${formatPrice(t.listing.price, lang)}）`)}
                    </p>
                    <p className={`truncate text-sm ${needsMe ? "font-bold" : "text-zinc-500"}`}>
                      {t.lastMessage ? messageText(t.lastMessage, lang) : d.trades.partner(other)}
                    </p>
                  </div>
                  {needsMe && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-brand-600" aria-label={d.trades.needsAction} />}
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
        {d.trades.empty}
      </p>
    );
  }

  return (
    <>
      {section(d.trades.active, active)}
      {section(d.trades.done, done)}
    </>
  );
}

export default async function TradesPage() {
  const d = dict(await getLang());
  return (
    <main className="mx-auto w-full pb-8 md:max-w-2xl">
      <h1 className="mt-4 text-[17px] font-bold md:text-2xl">{d.trades.title}</h1>
      <Suspense fallback={<ListSkeleton />}>
        <TradeList />
      </Suspense>
    </main>
  );
}
