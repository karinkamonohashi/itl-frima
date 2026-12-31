"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useT } from "./LangProvider";

// ヘッダーの 🔔。読んでいないお知らせがあると赤い点（数）がつく。
// 画面を移るたびと、お知らせ一覧で既読にしたときに、数を取り直す
export default function NotificationBell({ initial }: { initial: number }) {
  const [count, setCount] = useState(initial);
  const pathname = usePathname();
  const t = useT();

  useEffect(() => {
    let alive = true;
    const refresh = () => {
      void createClient()
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .is("read_at", null)
        .then(({ count: c, error }) => {
          if (alive && !error) setCount(c ?? 0);
        });
    };
    refresh();
    window.addEventListener("notifications-read", refresh);
    return () => {
      alive = false;
      window.removeEventListener("notifications-read", refresh);
    };
  }, [pathname]);

  return (
    <Link
      href="/notifications"
      data-guide="bell"
      aria-label={count > 0 ? `${t.notifications.bell}（${t.notifications.unread(count)}）` : t.notifications.bell}
      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
      {count > 0 && (
        <span className="absolute right-0.5 top-0.5 min-w-4 rounded-full bg-rose-500 px-1 text-center text-[10px] font-bold leading-4 text-white" aria-hidden>
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}
