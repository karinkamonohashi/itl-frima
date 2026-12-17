import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import BottomNav, { BottomNavView } from "@/components/BottomNav";
import "./globals.css";

export const metadata: Metadata = {
  title: "わうわう教科書",
  description: "中央大学 国際情報学部の学生同士で教科書を譲り合う、学生による非公式サービス",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="flex min-h-full flex-col pb-20">
        <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
          <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
            <Link href="/" className="leading-tight">
              <span className="block text-lg font-black tracking-tight text-emerald-800 dark:text-emerald-400">わうわう教科書</span>
              <span className="block text-[11px] text-zinc-500">国際情報学部（iTL）向け</span>
            </Link>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">
              試作版
            </span>
          </div>
        </header>
        <div className="mx-auto w-full max-w-3xl flex-1 px-4">{children}</div>
        <footer className="mx-auto max-w-3xl px-4 py-6 text-center text-xs text-zinc-500">
          ※ 中央大学とは関係のない、学生による非公式サービスです。
        </footer>
        <Suspense fallback={<BottomNavView pathname="" />}>
          <BottomNav />
        </Suspense>
      </body>
    </html>
  );
}
