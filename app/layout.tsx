import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import BottomNav, { BottomNavView } from "@/components/BottomNav";
import HeaderNav, { HeaderNavView } from "@/components/HeaderNav";
import { getCurrentUserId } from "@/lib/listings";
import { countTradesNeedingMe } from "@/lib/trades";
import "./globals.css";

export const metadata: Metadata = {
  title: "わうわう教科書",
  description: "中央大学 国際情報学部の学生同士で教科書を譲り合う、学生による非公式サービス",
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="flex min-h-full flex-col pb-20 md:pb-0">
        <header className="sticky top-0 z-20 h-14 border-b border-zinc-200 bg-surface/95 backdrop-blur dark:border-zinc-800">
          <div className="mx-auto flex h-full max-w-5xl items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2 leading-tight">
              {/* オリジナルのロゴ：開いた本 */}
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-700 text-white dark:bg-brand-400 dark:text-brand-950">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
                  <path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13" />
                </svg>
              </span>
              <span>
                <span className="block text-base font-black tracking-tight text-brand-800 dark:text-brand-300">わうわう教科書</span>
                <span className="block text-[10px] text-zinc-500">国際情報学部（iTL）の教科書フリマ</span>
              </span>
            </Link>
            <div className="flex items-center gap-3">
              <Suspense fallback={<HeaderNavView pathname="" />}>
                <HeaderNavWithBadge />
              </Suspense>
              <span className="rounded-full bg-accent-100 px-2 py-0.5 text-[11px] text-accent-900 dark:bg-accent-900/50 dark:text-accent-100">
                試作版
              </span>
            </div>
          </div>
        </header>
        <div className="mx-auto w-full max-w-5xl flex-1 px-4">{children}</div>
        <footer className="mx-auto max-w-5xl px-4 py-6 text-center text-xs text-zinc-500">
          <p>※ 中央大学とは関係のない、学生による非公式サービスです。</p>
          <p className="mt-2 space-x-3">
            <Link href="/guide" className="underline">
              使い方
            </Link>
            <Link href="/terms" className="underline">
              利用規約（案）
            </Link>
          </p>
        </footer>
        <Suspense fallback={<BottomNavView pathname="" />}>
          <NavWithBadge />
        </Suspense>
      </body>
    </html>
  );
}
