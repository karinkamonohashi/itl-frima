import Link from "next/link";
import { ListSkeleton } from "@/components/Skeleton";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import ListingCard, { LISTING_GRID } from "@/components/ListingCard";
import { listMyListings } from "@/lib/listings";
import { getLikeCounts } from "@/lib/likes";
import { getT } from "@/lib/i18n-server";
import LangSwitch from "@/components/LangSwitch";
import { label } from "@/lib/i18n";
import EmptyState, { EmptyAction } from "@/components/EmptyState";

// メニューの左の小さい絵（線だけのアイコン）
const MENU_ICONS = {
  bell: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm9 2-4-4",
  heart: "M12 20.5C12 20.5 3 15 3 8.8 3 6.1 5.1 4 7.7 4c1.8 0 3.3 1 4.3 2.4C13 5 14.5 4 16.3 4 18.9 4 21 6.1 21 8.8 21 15 12 20.5 12 20.5z",
  chat: "M4 5h16v11H8l-4 4z",
  mail: "M3 6h18v12H3zm0 0 9 7 9-7",
  help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm-2.5-11.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7m0 3h.01",
  flag: "M5 21V4m0 0h11l-2 4 2 4H5",
  pen: "M4 20h4L19 9l-4-4L4 16zm9-13 4 4",
  doc: "M7 3h7l5 5v13H7zm7 0v5h5M10 13h6m-6 4h6",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-13v4l3 2",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9S9.5 5.5 12 3z",
} as const;

function MenuIcon({ name }: { name: keyof typeof MENU_ICONS }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-zinc-500 dark:text-zinc-400" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={MENU_ICONS[name]} />
    </svg>
  );
}

async function logout() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/mypage");
}

// 自分の出品の一覧
async function MyListings({ userId }: { userId: string }) {
  const t = await getT();
  const items = await listMyListings(userId).catch(() => []);
  const counts = await getLikeCounts(items.map((l) => l.id));
  return (
    <section className="mt-7">
      <h2 className="mb-3 text-[17px] font-bold md:text-xl">{t.mypage.myListings(items.length)}</h2>
      {items.length === 0 ? (
        <EmptyState icon="book">
          <p>{t.mypage.noListings}</p>
          <EmptyAction href="/sell">{t.mypage.sell}</EmptyAction>
        </EmptyState>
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
      <div className="mt-6 rounded-2xl bg-zinc-50 p-6 text-center dark:bg-zinc-900/60">
        <p className="text-sm">{t.mypage.notLoggedIn}</p>
        <Link
          href="/login"
          className="mt-4 inline-flex h-12 items-center rounded-xl bg-brand-700 px-6 text-[15px] font-bold text-white dark:bg-brand-400 dark:text-brand-950"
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
    <div className="mt-4">
      {/* プロフィールの板 */}
      <div className="flex items-center gap-3 rounded-2xl bg-zinc-50 p-4 dark:bg-zinc-900/60">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-700 text-xl font-bold text-white ring-4 ring-white dark:bg-zinc-700 dark:ring-zinc-800">
          {(profile?.nickname || email).slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className={profile?.nickname ? "truncate font-bold" : "font-bold text-zinc-500"}>
            {profile?.nickname || t.mypage.noNickname}
            {profile?.grade && (
              <span className="ml-2 text-xs font-normal text-zinc-500">{label(t.labels.grades, profile.grade)}</span>
            )}
          </p>
          <p className="mt-0.5 truncate text-xs text-zinc-500">{email}</p>
        </div>
        <Link
          href="/mypage/profile"
          className="tap flex h-9 shrink-0 items-center rounded-full border border-zinc-300 bg-surface px-3.5 text-[13px] font-bold transition active:scale-95 dark:border-zinc-700"
        >
          {t.mypage.editProfile}
        </Link>
      </div>
      <MyListings userId={userId!} />
      <ul className="mt-8 divide-y divide-zinc-100 overflow-hidden rounded-2xl bg-surface text-sm ring-1 ring-zinc-200 md:max-w-3xl dark:divide-zinc-800 dark:ring-zinc-800">
        {(
          [
            ["/notifications", t.mypage.links.notifications, "bell"],
            ["/wanted", t.mypage.links.wanted, "search"],
            ["/likes", t.mypage.links.likes, "heart"],
            ["/trades", t.mypage.links.trades, "chat"],
            ["/mypage/profile", t.mypage.links.email, "mail"],
            ["/guide", t.mypage.links.guide, "help"],
            ["/welcome", t.mypage.links.welcome, "flag"],
            ["/mypage/feedback", t.mypage.links.feedback, "pen"],
            ["/terms", t.mypage.links.terms, "doc"],
          ] as const
        ).map(([href, m, icon]) => (
          <li key={href}>
            <Link href={href} className="flex min-h-13 items-center gap-3 px-4 py-3 transition-colors hover:bg-zinc-50 active:bg-zinc-100 dark:hover:bg-zinc-900 dark:active:bg-zinc-800">
              <MenuIcon name={icon} />
              <span className="min-w-0 flex-1">{m}</span>
              <span className="text-lg leading-none text-zinc-400 dark:text-zinc-600" aria-hidden>
                ›
              </span>
            </Link>
          </li>
        ))}
        {t.mypage.soon.map((m) => (
          <li key={m} className="flex min-h-13 items-center gap-3 px-4 py-3 text-zinc-500">
            <MenuIcon name="clock" />
            <span className="min-w-0 flex-1">{m}</span>
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">{t.mypage.comingSoon}</span>
          </li>
        ))}
        <li className="flex min-h-13 items-center gap-3 px-4 py-2.5">
          <MenuIcon name="globe" />
          <span className="min-w-0 flex-1">{t.mypage.language}</span>
          <LangSwitch />
        </li>
      </ul>
      <form action={logout} className="mt-6 md:max-w-3xl">
        <button className="h-12 w-full rounded-xl border border-zinc-300 text-sm font-bold text-zinc-700 transition active:scale-[0.99] dark:border-zinc-700 dark:text-zinc-300">
          {t.mypage.logout}
        </button>
      </form>
      <p className="mt-2 text-center md:max-w-3xl">
        <Link href="/mypage/delete" className="inline-flex h-11 items-center text-xs text-zinc-500 underline underline-offset-2">
          {t.mypage.deleteAccount}
        </Link>
      </p>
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
      <footer className="mt-8 text-center text-xs leading-relaxed text-zinc-500">
        <p>{t.footer.unofficial}</p>
        <p className="mt-1 flex justify-center gap-4">
          <Link href="/guide" className="inline-flex h-11 items-center underline underline-offset-2">
            {t.footer.guide}
          </Link>
          <Link href="/terms" className="inline-flex h-11 items-center underline underline-offset-2">
            {t.footer.terms}
          </Link>
        </p>
      </footer>
    </main>
  );
}
