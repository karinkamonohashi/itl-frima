"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "./LangProvider";

// パソコン（横幅が広い画面）のときだけ、ヘッダーに出すメニュー。
// スマホでは下のメニュー（BottomNav）を使うので隠す。
const LINKS = [
  { href: "/", key: "home" },
  { href: "/likes", key: "likes" },
  { href: "/trades", key: "trades" },
  { href: "/mypage", key: "mypage" },
] as const;

export default function HeaderNav({ tradeBadge = 0 }: { tradeBadge?: number }) {
  return <HeaderNavView pathname={usePathname()} tradeBadge={tradeBadge} />;
}

export function HeaderNavView({ pathname, tradeBadge = 0 }: { pathname: string; tradeBadge?: number }) {
  const t = useT();
  return (
    <nav className="hidden items-center gap-1 md:flex" aria-label={t.nav.mainMenu}>
      {LINKS.map((l) => {
        // ホームは「/」ぴったりのときだけ（startsWith だと全部の画面で光ってしまう）
        const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
        const badge = l.href === "/trades" ? tradeBadge : 0;
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`relative rounded-full px-3 py-1.5 text-sm transition hover:bg-zinc-100 dark:hover:bg-zinc-800 ${
              active ? "font-bold text-brand-700 dark:text-brand-400" : "text-zinc-600 dark:text-zinc-300"
            }`}
          >
            {t.nav[l.key]}
            {badge > 0 && (
              <span className="ml-1 inline-block min-w-4 rounded-full bg-rose-500 px-1 text-center text-[10px] font-bold leading-4 text-white">
                {badge > 9 ? "9+" : badge}
                <span className="sr-only">{t.nav.waiting}</span>
              </span>
            )}
          </Link>
        );
      })}
      <Link
        href="/sell"
        className="ml-2 flex items-center gap-1 rounded-full bg-brand-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-800 dark:bg-brand-400 dark:text-brand-950 dark:hover:bg-brand-300"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
          <path d="M12 5v14M5 12h14" />
        </svg>
        {t.nav.sellLong}
      </Link>
    </nav>
  );
}
