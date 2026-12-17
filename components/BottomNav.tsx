"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "ホーム", icon: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/#search", label: "さがす", icon: "M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm9 16-4-4" },
  { href: "/sell", label: "出品", icon: "M12 5v14M5 12h14", primary: true },
  { href: "/trades", label: "やりとり", icon: "M4 5h16v11H8l-4 4z" },
  { href: "/mypage", label: "マイページ", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0" },
];

// 今いるページ（パスは URL から読むので、ページによっては描画を待つ必要がある）
export default function BottomNav() {
  return <BottomNavView pathname={usePathname()} />;
}

// どのタブも選ばれていない状態でも描けるように、見た目だけの部品を分けておく
export function BottomNavView({ pathname }: { pathname: string }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
      <ul className="mx-auto grid max-w-3xl grid-cols-5">
        {TABS.map((t) => {
          const active = t.href === "/" ? pathname === "/" : pathname.startsWith(t.href.split("?")[0]) && !t.href.includes("#");
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${
                  active ? "text-emerald-700 dark:text-emerald-400" : "text-zinc-500"
                }`}
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full ${
                    t.primary ? "bg-emerald-700 text-white dark:bg-emerald-500 dark:text-zinc-950" : ""
                  }`}
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d={t.icon} />
                  </svg>
                </span>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
