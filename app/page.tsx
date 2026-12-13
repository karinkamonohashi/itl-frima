import Link from "next/link";
import { Suspense } from "react";
import ListingCard from "@/components/ListingCard";
import { FACULTIES, searchListings } from "@/lib/sample-listings";

// 検索ワードと学部の絞り込みは URL（?q=...&f=...）から読む。
// リクエストごとに変わる部分なので Suspense で囲む。
async function Results({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const f = typeof sp.f === "string" ? sp.f : "";
  const items = searchListings(q, f);

  const chip = (label: string, value: string) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (value) params.set("f", value);
    const active = f === value;
    return (
      <Link
        key={label}
        href={`/?${params.toString()}`}
        className={`shrink-0 rounded-full border px-3 py-1 text-sm ${
          active
            ? "border-emerald-700 bg-emerald-700 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950"
            : "border-zinc-300 dark:border-zinc-700"
        }`}
      >
        {label}
      </Link>
    );
  };

  return (
    <>
      <form action="/" className="mt-4 flex gap-2">
        {f && <input type="hidden" name="f" value={f} />}
        <input
          id="search"
          name="q"
          defaultValue={q}
          placeholder="書名・授業名・先生名でさがす"
          className="min-w-0 flex-1 rounded-full border border-zinc-300 bg-white px-4 py-2.5 text-base dark:border-zinc-700 dark:bg-zinc-900"
        />
        <button className="rounded-full bg-emerald-700 px-4 text-white dark:bg-emerald-500 dark:text-zinc-950">
          検索
        </button>
      </form>

      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        {chip("すべて", "")}
        {FACULTIES.map((fa) => chip(fa, fa))}
      </div>

      <h2 className="mb-3 mt-6 text-base font-bold">
        {q || f ? `検索結果 ${items.length}件` : "新着の教科書"}
      </h2>

      {items.length === 0 ? (
        <p className="rounded-lg bg-zinc-100 p-6 text-center text-sm text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
          見つかりませんでした。授業名や先生名でも試してみてください。
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4">
          {items.map((l) => (
            <ListingCard key={l.id} l={l} />
          ))}
        </div>
      )}
    </>
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="pb-6">
      <Suspense fallback={<div className="h-96" />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
