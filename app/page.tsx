import Link from "next/link";
import { GridSkeleton } from "@/components/Skeleton";
import { Suspense } from "react";
import ListingCard, { LISTING_GRID } from "@/components/ListingCard";
import LoginPrompt from "@/components/LoginPrompt";
import { CATEGORIES, getCurrentUserId, listListings } from "@/lib/listings";
import { getLikeCounts, getMyLikedIds } from "@/lib/likes";
import { getLang, getT } from "@/lib/i18n-server";
import ScrollRow from "@/components/ScrollRow";
import WantedCard from "@/components/WantedCard";
import { listWanted } from "@/lib/wanted";
import DemoPanel, { listDemoTrades } from "@/components/DemoPanel";
import { isDemo } from "@/lib/demo";

// 検索・絞り込み・並び替えは、ぜんぶ URL（?q=...&f=...&sort=...）に入れる。
// こうすると「戻る」ボタンや、URL を友達に送るだけで同じ画面を再現できる。
type Filters = { q: string; f: string; sort: "new" | "cheap"; open: boolean; free: boolean };

function hrefFor(cur: Filters, change: Partial<Filters>) {
  const next = { ...cur, ...change };
  const p = new URLSearchParams();
  if (next.q) p.set("q", next.q);
  if (next.f) p.set("f", next.f);
  if (next.sort !== "new") p.set("sort", next.sort);
  if (next.open) p.set("open", "1");
  if (next.free) p.set("free", "1");
  const s = p.toString();
  return s ? `/?${s}` : "/";
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={`flex h-9 shrink-0 items-center rounded-full px-4 text-[14px] transition ${
        active
          ? "bg-brand-700 font-semibold text-white dark:bg-brand-400 dark:text-brand-950"
          : "bg-white text-zinc-700 ring-1 ring-zinc-300 ring-inset dark:bg-transparent dark:text-zinc-300 dark:ring-zinc-700"
      }`}
    >
      {children}
    </Link>
  );
}

function Toggle({ href, on, children }: { href: string; on: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-pressed={on}
      className={`flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs ${
        on ? "bg-brand-100 font-bold text-brand-800 dark:bg-brand-900/60 dark:text-brand-200" : "text-zinc-500"
      }`}
    >
      <span
        className={`flex h-3.5 w-3.5 items-center justify-center rounded-[4px] border text-[9px] leading-none ${
          on ? "border-brand-700 bg-brand-700 text-white dark:border-brand-400 dark:bg-brand-400 dark:text-brand-950" : "border-zinc-400"
        }`}
      >
        {on ? "✓" : ""}
      </span>
      {children}
    </Link>
  );
}

const WANTED_MAX = 12; // ホームに並べる数。これより多い時は、最後に「すべて見る」のカードを足す

// ホームの「探しています」。出品とまちがえないように、山吹色の帯に入れて、横にスクロールするカードを並べる
async function WantedStrip({ userId }: { userId: string }) {
  const [t, lang, items] = await Promise.all([getT(), getLang(), listWanted(WANTED_MAX + 1)]);
  if (!items.length) return null;
  return (
    <section
      aria-labelledby="wanted-heading"
      className="-mx-4 mb-7 mt-4 bg-accent-100 px-4 py-4 text-accent-900 md:mx-0 md:rounded-2xl md:px-5 dark:bg-accent-950 dark:text-accent-400"
    >
      <ScrollRow
        heading={
          <>
            <div className="min-w-0 flex-1">
              <h2 id="wanted-heading" className="text-[17px] font-bold md:text-xl">
                {t.wanted.title}
              </h2>
              <p className="text-xs">{t.wanted.homeHint}</p>
            </div>
            <Link href="/wanted" className="shrink-0 py-2 text-sm font-bold">
              {t.wanted.seeAll} ›
            </Link>
          </>
        }
      >
        {items.slice(0, WANTED_MAX).map((w) => (
          <li key={w.id} className="flex w-60 shrink-0 snap-start">
            <WantedCard w={w} userId={userId} t={t} lang={lang} compact />
          </li>
        ))}
        {items.length > WANTED_MAX && (
          <li className="flex w-32 shrink-0 snap-start">
            <Link href="/wanted" className="flex flex-1 items-center justify-center rounded-xl border border-accent-900/30 text-sm font-bold dark:border-accent-400/40">
              {t.wanted.seeAll} ›
            </Link>
          </li>
        )}
      </ScrollRow>
    </section>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const [userId, t] = await Promise.all([getCurrentUserId(), getT()]);
  if (!userId) return <LoginPrompt />;

  const sp = await searchParams;
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const cur: Filters = {
    q: str(sp.q),
    f: str(sp.f),
    sort: sp.sort === "cheap" ? "cheap" : "new",
    open: sp.open === "1",
    free: sp.free === "1",
  };
  const filtered = !!(cur.q || cur.f || cur.open || cur.free);

  let items: Awaited<ReturnType<typeof listListings>>;
  let liked: Set<string>;
  let counts: Map<string, number>;
  try {
    [items, liked] = await Promise.all([
      listListings({ q: cur.q, category: cur.f, sort: cur.sort, openOnly: cur.open, freeOnly: cur.free }),
      getMyLikedIds(),
    ]);
    counts = await getLikeCounts(items.map((l) => l.id));
  } catch (e) {
    console.error("listListings failed", e);
    return (
      <p className="mt-8 rounded-xl bg-red-100 p-6 text-center text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
        {t.home.loadFailed}
      </p>
    );
  }

  // デモ版で取引が1つもない＝ゲストの記録が片づけられたあと。もう一度入り口から
  const demoTrades = isDemo ? await listDemoTrades() : [];
  if (isDemo && demoTrades.length === 0) return <LoginPrompt />;

  return (
    <>
      {isDemo && !filtered && <DemoPanel userId={userId} trades={demoTrades} />}
      {/* 上にくっついてくる検索バー。スクロールしてもすぐ探せる */}
      <div className="sticky top-14 z-10 -mx-4 border-b border-zinc-200/70 bg-background/95 px-4 pb-2 pt-3 backdrop-blur dark:border-zinc-800/70">
        <form action="/" role="search" className="relative">
          {cur.f && <input type="hidden" name="f" value={cur.f} />}
          {cur.sort !== "new" && <input type="hidden" name="sort" value={cur.sort} />}
          {cur.open && <input type="hidden" name="open" value="1" />}
          {cur.free && <input type="hidden" name="free" value="1" />}
          <svg
            viewBox="0 0 24 24"
            className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <input
            id="search"
            type="search"
            name="q"
            defaultValue={cur.q}
            enterKeyHint="search"
            placeholder={t.home.searchPlaceholder}
            aria-label={t.home.searchLabel}
            className="h-11 w-full rounded-full bg-zinc-100 pl-11 pr-4 text-base outline-none focus:ring-2 focus:ring-brand-500 dark:bg-zinc-900"
          />
        </form>

        <div className="no-scrollbar -mx-4 mt-2.5 flex gap-2 overflow-x-auto px-4">
          <Chip href={hrefFor(cur, { f: "" })} active={!cur.f}>
            {t.home.all}
          </Chip>
          {CATEGORIES.map((c) => (
            <Chip key={c} href={hrefFor(cur, { f: c })} active={cur.f === c}>
              {t.labels.categories[c] ?? c}
            </Chip>
          ))}
        </div>
      </div>

      {/* 絞り込みをしていないときだけ、上に「探しています」を少し出す（なければ出さない） */}
      {!filtered && <WantedStrip userId={userId} />}

      <div className="mb-3 mt-4 flex items-center justify-between gap-2">
        {/* ここから下が出品。検索・絞り込みのときは件数を出す */}
        <h2 className="shrink-0 text-[17px] font-bold md:text-xl">{filtered ? t.home.results(items.length) : t.home.listings}</h2>
        <div className="no-scrollbar ml-auto flex items-center gap-1 overflow-x-auto">
          <Toggle href={hrefFor(cur, { open: !cur.open })} on={cur.open}>
            {t.home.openOnly}
          </Toggle>
          <Toggle href={hrefFor(cur, { free: !cur.free })} on={cur.free}>
            {t.home.freeOnly}
          </Toggle>
          <Link
            href={hrefFor(cur, { sort: cur.sort === "new" ? "cheap" : "new" })}
            scroll={false}
            className="flex shrink-0 items-center gap-0.5 rounded-md px-2 py-1 text-xs font-bold text-zinc-600 dark:text-zinc-300"
            aria-label={t.home.sortLabel}
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
              <path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4" />
            </svg>
            {cur.sort === "new" ? t.home.sortNew : t.home.sortCheap}
          </Link>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl bg-surface p-6 text-center text-sm text-zinc-600 ring-1 ring-zinc-200 dark:text-zinc-400 dark:ring-zinc-800">
          {filtered ? (
            <>
              <p>{t.home.noMatch}</p>
              {/* 見つからなかったら「探しています」に書けるようにする */}
              <Link
                href={cur.q ? `/wanted?title=${encodeURIComponent(cur.q)}` : "/wanted"}
                className="mx-auto mt-4 flex h-11 max-w-xs items-center justify-center rounded-full bg-brand-700 px-5 text-sm font-semibold text-white dark:bg-brand-500 dark:text-zinc-950"
              >
                <span className="truncate">{cur.q ? t.wanted.writeQuery(cur.q) : t.wanted.writeLink}</span>
              </Link>
              <Link href="/" className="mt-3 inline-block font-bold text-brand-700 underline dark:text-brand-400">
                {t.home.reset}
              </Link>
            </>
          ) : (
            <>
              <p>{t.home.empty}</p>
              <Link href="/sell" className="mt-3 inline-block font-bold text-brand-700 underline dark:text-brand-400">
                {t.home.sellFirst}
              </Link>
              <Link href="/wanted" className="mt-2 block font-bold text-brand-700 underline dark:text-brand-400">
                {t.wanted.writeLink}
              </Link>
            </>
          )}
        </div>
      ) : (
        <div className={LISTING_GRID}>
          {items.map((l) => (
            <ListingCard
              key={l.id}
              l={l}
              liked={l.seller_id === userId ? undefined : liked.has(l.id)}
              likeCount={counts.get(l.id) ?? 0}
            />
          ))}
        </div>
      )}
    </>
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="pb-6">
      <Suspense fallback={<><div className="mt-3 h-11 animate-pulse rounded-full bg-zinc-200 dark:bg-zinc-800" /><GridSkeleton /></>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
