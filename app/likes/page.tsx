import Link from "next/link";
import { GridSkeleton } from "@/components/Skeleton";
import { Suspense } from "react";
import ListingCard from "@/components/ListingCard";
import LoginPrompt from "@/components/LoginPrompt";
import { getCurrentUserId } from "@/lib/listings";
import { getLikeCounts, listMyLikes } from "@/lib/likes";

// いいねした教科書の一覧（本人にしか見えない）
async function Likes() {
  const userId = await getCurrentUserId();
  if (!userId) return <LoginPrompt message="いいねした教科書を見るには、大学アカウントでログインしてください。" />;

  let items: Awaited<ReturnType<typeof listMyLikes>>;
  let counts: Map<string, number>;
  try {
    items = await listMyLikes();
    counts = await getLikeCounts(items.map((l) => l.id));
  } catch (e) {
    console.error("listMyLikes failed", e);
    return (
      <p className="mt-6 rounded-xl bg-red-100 p-6 text-center text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
        いいねを読み込めませんでした。データベースの準備（0003_likes.sql）が済んでいるか確認してください。
      </p>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mt-6 rounded-xl bg-surface p-8 text-center text-sm text-zinc-600 ring-1 ring-zinc-200 dark:text-zinc-400 dark:ring-zinc-800">
        <p className="text-3xl text-rose-400" aria-hidden>
          ♡
        </p>
        <p className="mt-2">気になる教科書の ♡ を押すと、ここに表示されます。</p>
        <Link href="/" className="mt-4 inline-block font-bold text-brand-700 underline dark:text-brand-400">
          教科書をさがす
        </Link>
      </div>
    );
  }

  const open = items.filter((l) => l.status === "open").length;
  return (
    <>
      <p className="mt-1 text-xs text-zinc-500">
        {items.length}冊（うち販売中 {open}冊）・いいねは相手に通知されません
      </p>
      <div className="mt-4 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
        {items.map((l) => (
          <ListingCard key={l.id} l={l} liked likeCount={counts.get(l.id) ?? 0} />
        ))}
      </div>
    </>
  );
}

export default function LikesPage() {
  return (
    <main className="pb-8">
      <h1 className="mt-4 text-[17px] font-bold md:text-2xl">いいね</h1>
      <Suspense fallback={<GridSkeleton count={6} />}>
        <Likes />
      </Suspense>
    </main>
  );
}
