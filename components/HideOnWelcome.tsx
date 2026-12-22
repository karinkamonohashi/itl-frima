"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

// 初めての人向けの案内（/welcome）の間は、ほかのページへ行くメニューを隠す。
// 途中でほかのページに飛んで、案内が終わらないままになるのを防ぐ
export function useOnWelcome() {
  return usePathname().startsWith("/welcome");
}

export default function HideOnWelcome({ children }: { children: React.ReactNode }) {
  return useOnWelcome() ? null : children;
}

// ヘッダーのロゴ。案内の間はリンクにしない（押してもホームに飛ばない）。
// URL を読むので Suspense で囲み、読むまでの間はふつうのリンクで出しておく
function LogoLinkInner({ className, children }: { className: string; children: React.ReactNode }) {
  if (useOnWelcome()) return <div className={className}>{children}</div>;
  return (
    <Link href="/" className={className}>
      {children}
    </Link>
  );
}
export function LogoLink({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <Link href="/" className={className}>
          {children}
        </Link>
      }
    >
      <LogoLinkInner className={className}>{children}</LogoLinkInner>
    </Suspense>
  );
}
