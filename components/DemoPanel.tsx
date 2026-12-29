import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n-server";
import DemoRestart from "./DemoRestart";

const ICONS = {
  chat: "M4 5h16v11H8l-4 4z",
  request: "M4 12.5l5 5L20 6.5",
  sell: "M12 5v14M5 12h14",
};

type DemoTrade = { id: string; status: string; seller_id: string };

// ゲストの取引。入った時に必ず2件できるので、1件もない＝ゲストの記録が片づけられたあと
export async function listDemoTrades(): Promise<DemoTrade[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("transactions").select("id, status, seller_id").order("updated_at", { ascending: false }).limit(100);
  return (data ?? []) as DemoTrade[];
}

// デモ版のホームの上に出す「ためしてみる」。取引中のチャット・届いたリクエスト・出品の3つの入り口だけ。
// 終わった物は「済み」にして、やりとりの一覧へつなぐ
export default async function DemoPanel({ userId, trades }: { userId: string; trades: DemoTrade[] }) {
  const t = await getT();
  const chat = trades.find((x) => x.status === "accepted");
  const request = trades.find((x) => x.status === "requested" && x.seller_id === userId);
  // 出品の画面は、授業名と教科書名を入れた状態で開く（全部を打たなくてもためせるように）
  const sell = `/sell?${new URLSearchParams({ course: "経済学", title: "経済学入門" })}`;

  const items = [
    { key: "chat", href: chat ? `/trades/${chat.id}` : "/trades", done: !chat },
    { key: "request", href: request ? `/trades/${request.id}` : "/trades", done: !request },
    { key: "sell", href: sell, done: false },
  ] as const;

  return (
    <section className="mb-1.5 mt-4 md:max-w-4xl">
      <div className="flex items-center justify-between gap-3">
        <h2 className="shrink-0 text-[15px] font-bold md:text-lg">{t.demo.tryTitle}</h2>
        <p className="mr-auto text-xs text-zinc-600 dark:text-zinc-400">{t.demo.photoNote}</p>
        <DemoRestart className="shrink-0 py-1 text-xs" />
      </div>
      <ul className="mt-2 grid grid-cols-3 gap-2 md:gap-3">
        {items.map((x) => (
          <li key={x.key}>
            <Link
              href={x.href}
              className="flex h-full flex-col gap-1.5 rounded-xl bg-surface p-3 ring-1 ring-zinc-300 transition-colors hover:bg-zinc-50 md:flex-row md:items-center md:gap-3 md:px-4 dark:ring-zinc-700 dark:hover:bg-zinc-900"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-700 text-white dark:bg-brand-400 dark:text-brand-950" aria-hidden>
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d={ICONS[x.key]} />
                </svg>
              </span>
              <span className="text-[13px] font-semibold leading-snug [word-break:auto-phrase] md:text-sm">
                {t.demo[x.key]}
                {x.done && <span className="ml-1 font-normal text-zinc-500">{t.demo.done}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
