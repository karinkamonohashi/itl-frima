import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import BottomNav, { BottomNavView } from "@/components/BottomNav";
import HeaderNav, { HeaderNavView } from "@/components/HeaderNav";
import { getCurrentUserId } from "@/lib/listings";
import { countTradesNeedingMe } from "@/lib/trades";
import LangProvider from "@/components/LangProvider";
import LangSwitch from "@/components/LangSwitch";
import { getLang } from "@/lib/i18n-server";
import { dict } from "@/lib/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: "わうわう教科書",
  description: "中央大学 国際情報学部の学生同士で教科書を譲り合う、学生による非公式サービス / Textbook swap for Chuo University iTL students",
};

// 「やりとり」に出す、自分が対応すべき取引の数（cache 済みなので、上と下のメニューで2回呼んでも DB は1回）
async function tradeBadge() {
  try {
    const userId = await getCurrentUserId();
    return userId ? await countTradesNeedingMe(userId) : 0;
  } catch {
    return 0; // DB の準備前などは、数を出さないだけ
  }
}

// スマホ用：下のメニュー
async function NavWithBadge() {
  return <BottomNav tradeBadge={await tradeBadge()} />;
}

// パソコン用：ヘッダーのメニュー
async function HeaderNavWithBadge() {
  return <HeaderNav tradeBadge={await tradeBadge()} />;
}

function Logo({ name, tagline }: { name: string; tagline?: string }) {
  return (
    <Link href="/" className="flex items-center gap-2 leading-tight">
      {/* オリジナルのロゴ：開いた本 */}
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-700 text-white dark:bg-brand-400 dark:text-brand-950">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
          <path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13" />
        </svg>
      </span>
      <span>
        <span className="block text-base font-black tracking-tight text-brand-800 dark:text-brand-300">{name}</span>
        {tagline && <span className="block text-xs text-zinc-500">{tagline}</span>}
      </span>
    </Link>
  );
}

const headerCls = "sticky top-0 z-20 h-14 border-b border-zinc-200 bg-surface/95 backdrop-blur dark:border-zinc-800";

// 言語（cookie）を読むまでの間に出す、文字のない枠だけの画面
function ShellFallback() {
  return (
    <header className={headerCls}>
      <div className="mx-auto flex h-full max-w-5xl items-center px-4">
        <Logo name="わうわう教科書" />
      </div>
    </header>
  );
}

// 言語を決めてから、ヘッダー・本文・フッター・下のメニューを描く
async function Shell({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const t = dict(lang);
  return (
    <LangProvider lang={lang}>
      <header className={headerCls}>
        <div className="mx-auto flex h-full max-w-5xl items-center justify-between px-4">
          <Logo name={t.meta.brand} tagline={t.meta.tagline} />
          <div className="flex items-center gap-3">
            <Suspense fallback={<HeaderNavView pathname="" />}>
              <HeaderNavWithBadge />
            </Suspense>
            <span className="rounded-full bg-accent-100 px-2 py-0.5 text-xs text-accent-900 dark:bg-accent-900/50 dark:text-accent-100">
              {t.meta.beta}
            </span>
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-5xl flex-1 px-4">{children}</div>
      <footer className="mx-auto max-w-5xl px-4 py-6 text-center text-xs text-zinc-500">
        <LangSwitch />
        <p className="mt-4">{t.footer.unofficial}</p>
        <p className="mt-2 space-x-3">
          <Link href="/guide" className="underline">
            {t.footer.guide}
          </Link>
          <Link href="/terms" className="underline">
            {t.footer.terms}
          </Link>
        </p>
      </footer>
      <Suspense fallback={<BottomNavView pathname="" />}>
        <NavWithBadge />
      </Suspense>
    </LangProvider>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="flex min-h-full flex-col pb-20 md:pb-0">
        <Suspense fallback={<ShellFallback />}>
          <Shell>{children}</Shell>
        </Suspense>
      </body>
    </html>
  );
}
