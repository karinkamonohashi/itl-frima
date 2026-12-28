import Link from "next/link";
import { ListSkeleton } from "@/components/Skeleton";
import { Suspense } from "react";
import BookCover from "@/components/BookCover";
import LoginPrompt from "@/components/LoginPrompt";
import EmptyState, { EmptyAction } from "@/components/EmptyState";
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
      <p className="mt-6 rounded-2xl bg-red-100 p-4 text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
        {d.trades.loadFailed}
      </p>
    );
  }

  const active = trades.filter((t) => isActive(t.status));
  const done = trades.filter((t) => !isActive(t.status));

  const section = (title: string, items: typeof trades) => (
    <section className="mt-6">
      <h2 className="px-1 text-xs font-bold tracking-wide text-zinc-500">
        {title} ({items.length})
      </h2>
      {items.length === 0 ? (
        <p className="mt-2 rounded-2xl bg-zinc-50 px-4 py-5 text-center text-sm text-zinc-500 dark:bg-zinc-900/60">{d.trades.none}</p>
      ) : (
        <ul className="mt-2 divide-y divide-zinc-100 overflow-hidden rounded-2xl bg-surface ring-1 ring-zinc-200 dark:divide-zinc-800 dark:ring-zinc-800">
          {items.map((t) => {
            const iAmBuyer = t.buyer_id === userId;
            const needsMe = needsMyAction(t, userId);
            const other = (iAmBuyer ? t.seller?.nickname : t.buyer?.nickname) || d.common.someStudent;
            return (
              <li key={t.id}>
                <Link href={`/trades/${t.id}`} className="flex items-center gap-3 px-3 py-3 transition-colors hover:bg-zinc-50 active:bg-zinc-100 dark:hover:bg-zinc-900 dark:active:bg-zinc-800">
                  <div className="w-12 shrink-0">
                    <BookCover title="" color={coverColor(t.listing_id)} photo={t.listing?.photos?.[0]} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 rounded bg-zinc-100 px-1.5 py-px text-[11px] font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">{iAmBuyer ? d.trades.buying : d.trades.selling}</span>
                      <span className="truncate text-xs font-bold text-brand-800 dark:text-brand-300">{statusLabel(t, iAmBuyer, d)}</span>
                      <span className="ml-auto shrink-0 text-xs text-zinc-500">{timeAgo(t.lastMessage?.created_at ?? t.updated_at, lang)}</span>
                    </div>
                    <p className="mt-1 truncate text-sm font-bold">
                      {t.listing?.title ?? d.trades.removedListing}
                      {t.listing && (lang === "en" ? ` (${formatPrice(t.listing.price, lang)})` : `（${formatPrice(t.listing.price, lang)}）`)}
                    </p>
                    <p className={`mt-0.5 truncate text-[13px] ${needsMe ? "font-bold text-foreground" : "text-zinc-500"}`}>
                      {t.lastMessage ? messageText(t.lastMessage, lang) : d.trades.partner(other)}
                    </p>
                  </div>
                  {needsMe ? (
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-brand-700 dark:bg-brand-300" aria-label={d.trades.needsAction} />
                  ) : (
                    <span className="shrink-0 text-lg leading-none text-zinc-400 dark:text-zinc-600" aria-hidden>
                      ›
                    </span>
                  )}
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
      <EmptyState icon="chat" className="mt-6">
        <p>{d.trades.empty}</p>
        <EmptyAction href="/">{d.likes.browse}</EmptyAction>
      </EmptyState>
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
