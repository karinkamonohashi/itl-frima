"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "./LangProvider";

// フリマアプリでよくある並び：左から「見る → 気になる → 売る → 連絡 → 自分」
const TABS = [
  { href: "/", key: "home" as const, icon: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  {
    href: "/likes",
    key: "likes" as const,
    icon: "M12 20.5C12 20.5 3 15 3 8.8 3 6.1 5.1 4 7.7 4c1.8 0 3.3 1 4.3 2.4C13 5 14.5 4 16.3 4 18.9 4 21 6.1 21 8.8 21 15 12 20.5 12 20.5z",
  },
  { href: "/sell", key: "sell" as const, icon: "M12 5v14M5 12h14", primary: true },
  { href: "/trades", key: "trades" as const, icon: "M4 5h16v11H8l-4 4z" },
  { href: "/mypage", key: "mypage" as const, icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0" },
];

// 今いるページ（パスは URL から読むので、ページによっては描画を待つ必要がある）
export default function BottomNav({ tradeBadge = 0 }: { tradeBadge?: number }) {
  return <BottomNavView pathname={usePathname()} tradeBadge={tradeBadge} />;
}

// どのタブも選ばれていない状態でも描けるように、見た目だけの部品を分けておく
export function BottomNavView({ pathname, tradeBadge = 0 }: { pathname: string; tradeBadge?: number }) {
  const tr = useT();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t md:hidden border-zinc-200 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-zinc-800">
      <ul className="mx-auto grid max-w-5xl grid-cols-5">
        {TABS.map((t) => {
          const active = t.href === "/" ? pathname === "/" : pathname.startsWith(t.href);
          const badge = t.href === "/trades" ? tradeBadge : 0;
          if (t.primary) {
            return (
              <li key={t.href} className="flex justify-center">
                <Link
                  href={t.href}
                  data-guide="nav-sell"
                  className="-mt-4 flex flex-col items-center gap-0.5 text-xs font-bold text-brand-800 dark:text-brand-300"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-700 text-white shadow-lg shadow-brand-700/30 ring-4 ring-surface dark:bg-brand-400 dark:text-brand-950">
                    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
                      <path d={t.icon} />
                    </svg>
                  </span>
                  {tr.nav[t.key]}
                </Link>
              </li>
            );
          }
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-2 text-xs ${
                  active ? "font-bold text-brand-700 dark:text-brand-400" : "text-zinc-500"
                }`}
              >
                <span className="relative flex h-7 w-7 items-center justify-center">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-6 w-6"
                    fill={active && t.href !== "/trades" ? "currentColor" : "none"}
                    fillOpacity={0.15}
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <path d={t.icon} />
                  </svg>
                  {badge > 0 && (
                    <span className="absolute -right-1.5 -top-1 min-w-4 rounded-full bg-rose-500 px-1 text-center text-[10px] font-bold leading-4 text-white ring-2 ring-surface">
                      {badge > 9 ? "9+" : badge}
                      <span className="sr-only">{tr.nav.waiting}</span>
                    </span>
                  )}
                </span>
                {tr.nav[t.key]}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
