import Link from "next/link";
import { ListSkeleton } from "@/components/Skeleton";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import ListingCard, { LISTING_GRID } from "@/components/ListingCard";
import { listMyListings } from "@/lib/listings";
import { getLikeCounts } from "@/lib/likes";
import { getLang, getT } from "@/lib/i18n-server";
import { listCommentsOnMyListings } from "@/lib/comments";
import LangSwitch from "@/components/LangSwitch";
import { label, timeAgo } from "@/lib/i18n";

async function logout() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/mypage");
}

// 自分の出品に、ほかの人がつけた新しいコメント（質問に気づけるように）。1件もなければ何も出さない
async function NewComments({ userId }: { userId: string }) {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  const items = await listCommentsOnMyListings(userId);
  if (!items.length) return null;
  return (
    <section className="mt-6 md:max-w-3xl">
      <h2 className="mb-3 text-lg font-semibold md:text-xl">{t.comments.onMine}</h2>
      <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl bg-surface text-sm ring-1 ring-zinc-200 dark:divide-zinc-800 dark:ring-zinc-800">
        {items.map((c) => (
          <li key={c.id}>
            <Link href={`/listings/${c.listing.id}#comments`} className="block px-4 py-3">
              <p className="flex gap-2 text-xs text-zinc-500">
                <span className="min-w-0 truncate font-semibold text-zinc-800 dark:text-zinc-200">{c.listing.course ?? c.listing.title}</span>
                <span className="ml-auto shrink-0">{timeAgo(c.created_at, lang)}</span>
              </p>
              <p className="mt-1 line-clamp-2 break-words">
                <span className="text-zinc-500">{c.author?.nickname || t.common.someStudent}{lang === "en" ? ": " : "："}</span>
                {c.body}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

// 自分の出品の一覧
async function MyListings({ userId }: { userId: string }) {
  const t = await getT();
  const items = await listMyListings(userId).catch(() => []);
  const counts = await getLikeCounts(items.map((l) => l.id));
  return (
    <section className="mt-6">
      <h2 className="mb-3 text-lg font-semibold md:text-xl">{t.mypage.myListings(items.length)}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-zinc-500">
          {t.mypage.noListings}
          <Link href="/sell" className="ml-1 font-bold text-brand-700 underline dark:text-brand-400">
            {t.mypage.sell}
          </Link>
        </p>
      ) : (
        <div className={LISTING_GRID}>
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
  const t = await getT();
  let email: string | undefined;
  let userId: string | undefined;
  let profile: { nickname: string | null; grade: string | null } | null = null;
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    email = data?.claims?.email as string | undefined;
    userId = data?.claims?.sub as string | undefined;
    if (userId) {
      const { data: p } = await supabase.from("profiles").select("nickname, grade").eq("id", userId).maybeSingle();
      profile = p;
    }
  }

  if (!email) {
    return (
      <div className="mt-6 rounded-lg bg-zinc-100 p-6 text-center dark:bg-zinc-900">
        <p className="text-sm">{t.mypage.notLoggedIn}</p>
        <Link
          href="/login"
          className="mt-4 inline-flex h-11 items-center rounded-lg bg-brand-700 px-6 text-sm font-semibold text-white dark:bg-brand-500 dark:text-zinc-950"
        >
          {t.common.loginWithUni}
        </Link>
        <div className="mt-6 flex justify-center">
          <LangSwitch />
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <div className="flex items-center gap-3">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-700 text-xl font-bold text-white">
          {(profile?.nickname || email).slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className={profile?.nickname ? "truncate font-bold" : "font-bold text-zinc-500"}>
            {profile?.nickname || t.mypage.noNickname}
            {profile?.grade && (
              <span className="ml-2 text-xs font-normal text-zinc-500">{label(t.labels.grades, profile.grade)}</span>
            )}
          </p>
          <p className="truncate text-sm text-zinc-500">{email}</p>
        </div>
        <Link
          href="/mypage/profile"
          className="flex h-9 shrink-0 items-center rounded-full border border-zinc-300 px-4 text-sm font-semibold dark:border-zinc-700"
        >
          {t.mypage.editProfile}
        </Link>
      </div>
      <NewComments userId={userId!} />
      <MyListings userId={userId!} />
      <ul className="mt-6 md:max-w-3xl divide-y divide-zinc-200 overflow-hidden rounded-xl bg-surface text-sm ring-1 ring-zinc-200 dark:divide-zinc-800 dark:ring-zinc-800">
        {[
          ["/likes", t.mypage.links.likes],
          ["/trades", t.mypage.links.trades],
          ["/guide", t.mypage.links.guide],
          ["/mypage/feedback", t.mypage.links.feedback],
          ["/terms", t.mypage.links.terms],
        ].map(([href, m]) => (
          <li key={href}>
            <Link href={href} className="flex justify-between px-4 py-3">
              {m}
              <span className="text-zinc-500" aria-hidden>
                ›
              </span>
            </Link>
          </li>
        ))}
        {t.mypage.soon.map((m) => (
          <li key={m} className="flex justify-between px-4 py-3 text-zinc-500">
            {m}
            <span className="text-xs text-zinc-500">{t.mypage.comingSoon}</span>
          </li>
        ))}
        <li className="flex items-center justify-between gap-3 px-4 py-2.5">
          {t.mypage.language}
          <LangSwitch />
        </li>
      </ul>
      <form action={logout} className="mt-6 text-center">
        <button className="text-sm text-zinc-500 underline">{t.mypage.logout}</button>
      </form>
    </div>
  );
}

export default async function MyPage() {
  const t = await getT();
  return (
    <main className="mx-auto w-full pb-8">
      <h1 className="mt-4 text-[17px] font-bold md:text-2xl">{t.mypage.title}</h1>
      <Suspense fallback={<ListSkeleton rows={2} />}>
        <Account />
      </Suspense>
      {/* 「非公式サービスです」の注意と、使い方・規約へのリンク。全部の画面に出すとうるさいので、ここだけに置く */}
      <footer className="mt-10 text-center text-xs text-zinc-500">
        <p>{t.footer.unofficial}</p>
        <p className="mt-2 space-x-3">
          <Link href="/guide" className="underline">
            {t.footer.guide}
          </Link>
          <Link href="/terms" className="underline">
            {t.footer.terms}
          </Link>
        </p>
      </footer>
    </main>
  );
}
