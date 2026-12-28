import Link from "next/link";
import { GridSkeleton } from "@/components/Skeleton";
import { Suspense } from "react";
import ListingCard, { LISTING_GRID } from "@/components/ListingCard";
import LoginPrompt from "@/components/LoginPrompt";
import { CATEGORIES, getCurrentUserId, listListings } from "@/lib/listings";
import { getLikeCounts, getMyLikedIds } from "@/lib/likes";
import { getLang, getT } from "@/lib/i18n-server";
import WantedCard from "@/components/WantedCard";
import { listWanted } from "@/lib/wanted";
import EmptyState, { EmptyAction, EmptyLink } from "@/components/EmptyState";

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
      className={`tap flex h-9 shrink-0 items-center rounded-full px-4 text-[14px] transition active:scale-95 ${
        active
          ? "bg-brand-700 font-bold text-white dark:bg-brand-400 dark:text-brand-950"
          : "bg-surface text-zinc-700 ring-1 ring-zinc-300 ring-inset hover:bg-zinc-50 dark:text-zinc-300 dark:ring-zinc-700 dark:hover:bg-zinc-900"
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
      className={`tap flex h-8 shrink-0 items-center gap-1 rounded-full px-2 text-xs transition ${
        on ? "bg-brand-100 font-bold text-brand-800 dark:bg-zinc-800 dark:text-brand-200" : "text-zinc-600 dark:text-zinc-400"
      }`}
    >
      <span
        className={`flex h-4 w-4 items-center justify-center rounded-[5px] border ${
          on ? "border-brand-700 bg-brand-700 text-white dark:border-brand-400 dark:bg-brand-400 dark:text-brand-950" : "border-zinc-400 dark:border-zinc-600"
        }`}
      >
        {on && (
          <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="m2.5 6.2 2.3 2.3 4.7-5" />
          </svg>
        )}
      </span>
      {children}
    </Link>
  );
}

// ホームの「探しています」。横にスクロールするカードを数枚
async function WantedStrip({ userId }: { userId: string }) {
  const [t, lang, items] = await Promise.all([getT(), getLang(), listWanted(6)]);
  if (!items.length) return null;
  return (
    <section className="mb-5">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-[15px] font-bold md:text-lg">{t.wanted.title}</h2>
        <Link href="/wanted" className="tap flex items-center text-sm font-bold text-brand-700 dark:text-brand-300">
          {t.wanted.seeAll}
          <span aria-hidden className="ml-0.5 text-base leading-none">›</span>
        </Link>
      </div>
      <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 pt-0.5">
        {items.map((w) => (
          <WantedCard key={w.id} w={w} userId={userId} t={t} lang={lang} compact />
        ))}
      </div>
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
      <p className="mt-8 rounded-2xl bg-red-100 p-6 text-center text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
        {t.home.loadFailed}
      </p>
    );
  }

  return (
    <>
      {/* 上にくっついてくる検索バー。スクロールしてもすぐ探せる */}
      <div className="sticky top-14 z-10 -mx-4 border-b border-zinc-200/70 bg-background/95 px-4 pb-1.5 pt-3 backdrop-blur dark:border-zinc-800/70">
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
            className="h-11 w-full rounded-full bg-zinc-100 pl-11 pr-4 text-base outline-none transition focus:bg-surface focus:ring-2 focus:ring-zinc-900 dark:bg-zinc-900 dark:focus:ring-zinc-200"
          />
        </form>

        <div className="no-scrollbar -mx-4 mt-1.5 flex gap-2 overflow-x-auto px-4 py-1">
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

      <div className="mb-2 mt-2 flex items-center justify-between gap-2">
        {/* 見出し「新着の教科書」は画面には出さない（読み上げ用にだけ残す）。検索・絞り込みのときは件数を出す */}
        {filtered ? (
          <h2 className="shrink-0 text-[17px] font-bold md:text-2xl">{t.home.results(items.length)}</h2>
        ) : (
          <h2 className="sr-only">{t.home.newest}</h2>
        )}
        <div className="no-scrollbar ml-auto flex items-center gap-0.5 overflow-x-auto py-1.5">
          <Toggle href={hrefFor(cur, { open: !cur.open })} on={cur.open}>
            {t.home.openOnly}
          </Toggle>
          <Toggle href={hrefFor(cur, { free: !cur.free })} on={cur.free}>
            {t.home.freeOnly}
          </Toggle>
          <Link
            href={hrefFor(cur, { sort: cur.sort === "new" ? "cheap" : "new" })}
            scroll={false}
            className="tap flex h-8 shrink-0 items-center gap-1 rounded-full px-2 text-xs font-bold text-zinc-700 dark:text-zinc-300"
            aria-label={t.home.sortLabel}
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
              <path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4" />
            </svg>
            {cur.sort === "new" ? t.home.sortNew : t.home.sortCheap}
          </Link>
        </div>
      </div>

      {/* 絞り込みをしていないときだけ、上に「探しています」を少し出す（なければ出さない） */}
      {!filtered && <WantedStrip userId={userId} />}

      {items.length === 0 ? (
        filtered ? (
          <EmptyState icon="search">
            <p>{t.home.noMatch}</p>
            {/* 見つからなかったら「探しています」に書けるようにする */}
            <EmptyAction href={cur.q ? `/wanted?title=${encodeURIComponent(cur.q)}` : "/wanted"}>
              {cur.q ? t.wanted.writeQuery(cur.q) : t.wanted.writeLink}
            </EmptyAction>
            <EmptyLink href="/">{t.home.reset}</EmptyLink>
          </EmptyState>
        ) : (
          <EmptyState icon="book">
            <p>{t.home.empty}</p>
            <EmptyAction href="/sell">{t.home.sellFirst}</EmptyAction>
            <EmptyLink href="/wanted">{t.wanted.writeLink}</EmptyLink>
          </EmptyState>
        )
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
      <Suspense
        fallback={
          <>
            {/* 検索バーとチップの形だけ先に出す */}
            <div className="mt-3 h-11 animate-pulse rounded-full bg-zinc-100 dark:bg-zinc-900" />
            <div className="mt-2.5 flex gap-2 overflow-hidden">
              {[56, 76, 72, 84, 80].map((w) => (
                <div key={w} className="h-9 shrink-0 animate-pulse rounded-full bg-zinc-100 dark:bg-zinc-900" style={{ width: w }} />
              ))}
            </div>
            <GridSkeleton />
          </>
        }
      >
        <Results searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
