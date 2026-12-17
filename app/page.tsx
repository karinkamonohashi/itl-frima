import Link from "next/link";
import { GridSkeleton } from "@/components/Skeleton";
import { Suspense } from "react";
import ListingCard from "@/components/ListingCard";
import LoginPrompt from "@/components/LoginPrompt";
import { CATEGORIES, getCurrentUserId, listListings } from "@/lib/listings";
import { getLikeCounts, getMyLikedIds } from "@/lib/likes";

// 検索・絞り込み・並び替えは、ぜんぶ URL（?q=...&f=...&sort=...）に入れる。
// こうすると「戻る」ボタンや、URL を友達に送るだけで同じ画面を再現できる。
type Filters = { q: string; f: string; sort: "new" | "cheap"; open: boolean; free: boolean; thanks: boolean };

function hrefFor(cur: Filters, change: Partial<Filters>) {
  const next = { ...cur, ...change };
  const p = new URLSearchParams();
  if (next.q) p.set("q", next.q);
  if (next.f) p.set("f", next.f);
  if (next.sort !== "new") p.set("sort", next.sort);
  if (next.open) p.set("open", "1");
  if (next.free) p.set("free", "1");
  if (next.thanks) p.set("thanks", "1");
  const s = p.toString();
  return s ? `/?${s}` : "/";
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm transition ${
        active
          ? "bg-brand-700 font-bold text-white dark:bg-brand-400 dark:text-brand-950"
          : "bg-surface text-zinc-700 ring-1 ring-zinc-200 dark:text-zinc-300 dark:ring-zinc-800"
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

async function Results({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const userId = await getCurrentUserId();
  if (!userId) return <LoginPrompt />;

  const sp = await searchParams;
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const cur: Filters = {
    q: str(sp.q),
    f: str(sp.f),
    sort: sp.sort === "cheap" ? "cheap" : "new",
    open: sp.open === "1",
    free: sp.free === "1",
    thanks: sp.thanks === "1",
  };
  const filtered = !!(cur.q || cur.f || cur.open || cur.free || cur.thanks);

  let items: Awaited<ReturnType<typeof listListings>>;
  let liked: Set<string>;
  let counts: Map<string, number>;
  try {
    [items, liked] = await Promise.all([
      listListings({ q: cur.q, category: cur.f, sort: cur.sort, openOnly: cur.open, freeOnly: cur.free, thanksOnly: cur.thanks }),
      getMyLikedIds(),
    ]);
    counts = await getLikeCounts(items.map((l) => l.id));
  } catch (e) {
    console.error("listListings failed", e);
    return (
      <p className="mt-8 rounded-xl bg-red-100 p-6 text-center text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
        教科書の一覧を読み込めませんでした。データベースの準備（docs/SETUP_DATABASE.md）が済んでいるか確認してください。
      </p>
    );
  }

  return (
    <>
      {/* 上にくっついてくる検索バー。スクロールしてもすぐ探せる */}
      <div className="sticky top-14 z-10 -mx-4 border-b border-zinc-200/70 bg-background/95 px-4 pb-2 pt-3 backdrop-blur dark:border-zinc-800/70">
        <form action="/" role="search" className="relative">
          {cur.f && <input type="hidden" name="f" value={cur.f} />}
          {cur.sort !== "new" && <input type="hidden" name="sort" value={cur.sort} />}
          {cur.open && <input type="hidden" name="open" value="1" />}
          {cur.free && <input type="hidden" name="free" value="1" />}
          {cur.thanks && <input type="hidden" name="thanks" value="1" />}
          <svg
            viewBox="0 0 24 24"
            className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-400"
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
            placeholder="書名・授業名・先生名でさがす"
            aria-label="教科書をさがす"
            className="w-full rounded-full bg-surface py-2.5 pl-11 pr-4 text-base ring-1 ring-zinc-200 outline-none focus:ring-2 focus:ring-brand-500 dark:ring-zinc-800"
          />
        </form>

        <div className="no-scrollbar -mx-4 mt-2.5 flex gap-2 overflow-x-auto px-4">
          <Chip href={hrefFor(cur, { f: "" })} active={!cur.f}>
            すべて
          </Chip>
          {CATEGORIES.map((c) => (
            <Chip key={c} href={hrefFor(cur, { f: c })} active={cur.f === c}>
              {c}
            </Chip>
          ))}
        </div>
      </div>

      <div className="mb-3 mt-4 flex items-center justify-between gap-2">
        <h2 className="shrink-0 text-base font-bold">
          {filtered ? (
            <>
              検索結果 <span className="text-brand-700 dark:text-brand-400">{items.length}</span>件
            </>
          ) : (
            "新着の教科書"
          )}
        </h2>
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
          <Toggle href={hrefFor(cur, { open: !cur.open })} on={cur.open}>
            販売中のみ
          </Toggle>
          <Toggle href={hrefFor(cur, { free: !cur.free, thanks: false })} on={cur.free}>
            無料
          </Toggle>
          <Toggle href={hrefFor(cur, { thanks: !cur.thanks, free: false })} on={cur.thanks}>
            お気持ち
          </Toggle>
          <Link
            href={hrefFor(cur, { sort: cur.sort === "new" ? "cheap" : "new" })}
            scroll={false}
            className="flex shrink-0 items-center gap-0.5 rounded-md px-2 py-1 text-xs font-bold text-zinc-600 dark:text-zinc-300"
            aria-label="並び替えを切り替える"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
              <path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4" />
            </svg>
            {cur.sort === "new" ? "新着順" : "安い順"}
          </Link>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl bg-surface p-6 text-center text-sm text-zinc-600 ring-1 ring-zinc-200 dark:text-zinc-400 dark:ring-zinc-800">
          {filtered ? (
            <>
              <p>見つかりませんでした。授業名や先生名でも試してみてください。</p>
              <Link href="/" className="mt-3 inline-block font-bold text-brand-700 underline dark:text-brand-400">
                条件をリセット
              </Link>
            </>
          ) : (
            <>
              <p>まだ出品がありません。</p>
              <Link href="/sell" className="mt-3 inline-block font-bold text-brand-700 underline dark:text-brand-400">
                最初の1冊を出品する
              </Link>
            </>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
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
