import Link from "next/link";
import { ListSkeleton } from "@/components/Skeleton";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import ListingCard from "@/components/ListingCard";
import { listMyListings } from "@/lib/listings";
import { getLikeCounts } from "@/lib/likes";

async function logout() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/mypage");
}

// 自分の出品の一覧
async function MyListings({ userId }: { userId: string }) {
  const items = await listMyListings(userId).catch(() => []);
  const counts = await getLikeCounts(items.map((l) => l.id));
  return (
    <section className="mt-6">
      <h2 className="mb-3 text-lg font-semibold md:text-xl">出品した教科書（{items.length}）</h2>
      {items.length === 0 ? (
        <p className="text-sm text-zinc-500">
          まだ出品していません。
          <Link href="/sell" className="ml-1 font-bold text-brand-700 underline dark:text-brand-400">
            出品する
          </Link>
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
          {items.map((l) => (
            <ListingCard key={l.id} l={l} likeCount={counts.get(l.id) ?? 0} />
          ))}
        </div>
      )}
    </section>
  );
}

// ログイン状態（Cookie を読むので Suspense で囲む）
async function Account() {
  let email: string | undefined;
  let userId: string | undefined;
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    email = data?.claims?.email as string | undefined;
    userId = data?.claims?.sub as string | undefined;
  }

  if (!email) {
    return (
      <div className="mt-6 rounded-lg bg-zinc-100 p-6 text-center dark:bg-zinc-900">
        <p className="text-sm">ログインしていません</p>
        <Link
          href="/login"
          className="mt-4 inline-flex h-11 items-center rounded-lg bg-brand-700 px-6 text-sm font-semibold text-white dark:bg-brand-500 dark:text-zinc-950"
        >
          大学アカウントでログイン
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <div className="flex items-center gap-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-700 text-xl font-bold text-white">
          {email.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="font-bold">ニックネーム未設定</p>
          <p className="truncate text-sm text-zinc-500">{email}</p>
        </div>
      </div>
      <MyListings userId={userId!} />
      <ul className="mt-6 divide-y divide-zinc-200 overflow-hidden rounded-xl bg-surface text-sm ring-1 ring-zinc-200 dark:divide-zinc-800 dark:ring-zinc-800">
        {[
          ["/likes", "いいねした教科書"],
          ["/trades", "やりとり（取引の一覧）"],
          ["/guide", "使い方・よくある質問"],
          ["/terms", "利用規約（案）"],
        ].map(([href, m]) => (
          <li key={href}>
            <Link href={href} className="flex justify-between px-4 py-3">
              {m}
              <span className="text-zinc-400" aria-hidden>
                ›
              </span>
            </Link>
          </li>
        ))}
        {["購入した教科書", "評価", "プロフィールを編集"].map((m) => (
          <li key={m} className="flex justify-between px-4 py-3 text-zinc-500">
            {m}
            <span className="text-xs text-zinc-400">準備中</span>
          </li>
        ))}
      </ul>
      <form action={logout} className="mt-6 text-center">
        <button className="text-sm text-zinc-500 underline">ログアウト</button>
      </form>
    </div>
  );
}

export default function MyPage() {
  return (
    <main className="mx-auto w-full pb-8 md:max-w-3xl">
      <h1 className="mt-4 text-[17px] font-bold md:text-2xl">マイページ</h1>
      <Suspense fallback={<ListSkeleton rows={2} />}>
        <Account />
      </Suspense>
    </main>
  );
}
