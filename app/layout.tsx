import type { Metadata } from "next";
import { Suspense } from "react";
import BottomNav, { BottomNavView } from "@/components/BottomNav";
import HideOnWelcome, { LogoLink } from "@/components/HideOnWelcome";
import { LogoTag } from "@/components/LogoMark";
import HeaderNav, { HeaderNavView } from "@/components/HeaderNav";
import NotificationBell from "@/components/NotificationBell";
import { countUnreadNotifications } from "@/lib/notifications";
import { getCurrentUserId } from "@/lib/listings";
import { countTradesNeedingMe } from "@/lib/trades";
import LangProvider from "@/components/LangProvider";
import { getLang } from "@/lib/i18n-server";
import { dict } from "@/lib/i18n";
import { isDemo } from "@/lib/demo";
import "./globals.css";

export const metadata: Metadata = {
  title: "iTLフリマ",
  description: "中央大学 国際情報学部の学生どうしで、ゆずり合うフリマ（学生による非公式サービス） / Unofficial flea market for Chuo University iTL students",
  ...(isDemo && { robots: { index: false, follow: false } }), // デモ版は検索に出さない（本物と間違えないように）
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
  return (
    <HideOnWelcome>
      <BottomNav tradeBadge={await tradeBadge()} />
    </HideOnWelcome>
  );
}

// パソコン用：ヘッダーのメニュー
async function HeaderNavWithBadge() {
  return (
    <HideOnWelcome>
      <HeaderNav tradeBadge={await tradeBadge()} />
    </HideOnWelcome>
  );
}

// ヘッダーの 🔔（ログインしている人だけ）
async function unreadCount() {
  try {
    const userId = await getCurrentUserId();
    return userId ? await countUnreadNotifications() : null;
  } catch {
    return null; // DB の準備前などは出さない
  }
}
async function Bell() {
  const n = await unreadCount();
  return n === null ? null : (
    <HideOnWelcome>
      <NotificationBell initial={n} />
    </HideOnWelcome>
  );
}

function Logo({ name, tagline }: { name: string; tagline?: string }) {
  return (
    <LogoLink className="flex items-center gap-2 leading-tight">
      {/* オリジナルのマーク：値札（わくなしで大きく） */}
      <LogoTag className="h-10 w-auto shrink-0" />
      <span>
        <span className="block whitespace-nowrap text-base font-black tracking-tight text-brand-800 dark:text-brand-300">
          {/* 名前の最初の「i」だけ赤（アイコンの値札と同じ） */}
          {name.startsWith("i") ? (
            <>
              <span className="text-[#d01f37] dark:text-[#ff5c6c]">i</span>
              {name.slice(1)}
            </>
          ) : (
            name
          )}
        </span>
        {tagline && <span className="block text-xs text-zinc-500 md:hidden lg:block">{tagline}</span>}
      </span>
    </LogoLink>
  );
}

// デモ版の帯の高さ。チャットの画面が、この分だけ低くなる（app/trades/[id]/page.tsx）
const demoBar = isDemo ? ({ "--demo-bar": "1.75rem" } as React.CSSProperties) : undefined;

const headerCls = "sticky top-0 z-20 h-14 border-b border-zinc-200 bg-surface/95 backdrop-blur dark:border-zinc-800";

// 言語（cookie）を読むまでの間に出す、文字のない枠だけの画面
function ShellFallback() {
  return (
    <header className={headerCls}>
      <div className="mx-auto flex h-full max-w-[1368px] items-center px-4 md:px-9">
        <Logo name="iTLフリマ" />
      </div>
    </header>
  );
}

// 言語を決めてから、ヘッダー・本文・下のメニュー（注意書きのフッターはマイページだけ）を描く
async function Shell({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const t = dict(lang);
  return (
    <LangProvider lang={lang}>
      <header className={headerCls}>
        <div className="mx-auto flex h-full max-w-[1368px] items-center justify-between px-4 lg:px-9">
          <Logo name={t.meta.brand} tagline={t.meta.tagline} />
          <div className="flex items-center gap-2 md:gap-3">
            <Suspense fallback={<HeaderNavView pathname="" />}>
              <HeaderNavWithBadge />
            </Suspense>
            <Suspense fallback={null}>
              <Bell />
            </Suspense>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-accent-100 px-2 py-0.5 text-xs text-accent-900 dark:bg-accent-900/50 dark:text-accent-100">
              {isDemo ? t.meta.demo : t.meta.beta}
            </span>
          </div>
        </div>
      </header>
      {isDemo && (
        <p className="flex h-7 shrink-0 items-center justify-center whitespace-nowrap bg-zinc-900 px-2 text-xs text-white dark:bg-zinc-100 dark:text-zinc-900">{t.meta.demoNote}</p>
      )}
      <div className="mx-auto w-full max-w-[1368px] flex-1 px-4 md:px-9">{children}</div>
      <Suspense fallback={<BottomNavView pathname="" />}>
        <NavWithBadge />
      </Suspense>
    </LangProvider>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="flex min-h-full flex-col pb-20 md:pb-0" style={demoBar}>
        <Suspense fallback={<ShellFallback />}>
          <Shell>{children}</Shell>
        </Suspense>
      </body>
    </html>
  );
}
