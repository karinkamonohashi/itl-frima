import Link from "next/link";
import { GridSkeleton } from "@/components/Skeleton";
import { Suspense } from "react";
import ListingCard from "@/components/ListingCard";
import LoginPrompt from "@/components/LoginPrompt";
import { getCurrentUserId } from "@/lib/listings";
import { getLikeCounts, listMyLikes } from "@/lib/likes";
import { getT } from "@/lib/i18n-server";

// いいねした教科書の一覧（本人にしか見えない）
async function Likes() {
  const [userId, t] = await Promise.all([getCurrentUserId(), getT()]);
  if (!userId) return <LoginPrompt kind="likes" />;

  let items: Awaited<ReturnType<typeof listMyLikes>>;
  let counts: Map<string, number>;
  try {
    items = await listMyLikes();
    counts = await getLikeCounts(items.map((l) => l.id));
  } catch (e) {
    console.error("listMyLikes failed", e);
    return (
      <p className="mt-6 rounded-xl bg-red-100 p-6 text-center text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
        {t.likes.loadFailed}
      </p>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mt-6 rounded-xl bg-surface p-8 text-center text-sm text-zinc-600 ring-1 ring-zinc-200 dark:text-zinc-400 dark:ring-zinc-800">
        <p className="text-3xl text-rose-400" aria-hidden>
          ♡
        </p>
        <p className="mt-2">{t.likes.empty}</p>
        <Link href="/" className="mt-4 inline-block font-bold text-brand-700 underline dark:text-brand-400">
          {t.likes.browse}
        </Link>
      </div>
    );
  }

  const open = items.filter((l) => l.status === "open").length;
  return (
    <>
      <p className="mt-1 text-xs text-zinc-500">
        {t.likes.summary(items.length, open)}
      </p>
      <div className="mt-4 grid grid-cols-3 gap-x-1 gap-y-4 sm:grid-cols-4 sm:gap-x-3 md:grid-cols-5 md:gap-x-6 md:gap-y-6">
        {items.map((l) => (
          <ListingCard key={l.id} l={l} liked likeCount={counts.get(l.id) ?? 0} />
        ))}
      </div>
    </>
  );
}

export default async function LikesPage() {
  const t = await getT();
  return (
    <main className="pb-8">
      <h1 className="mt-4 text-[17px] font-bold md:text-2xl">{t.likes.title}</h1>
      <Suspense fallback={<GridSkeleton count={6} />}>
        <Likes />
      </Suspense>
    </main>
  );
}
