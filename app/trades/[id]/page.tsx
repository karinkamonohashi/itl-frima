import Link from "next/link";
import { ListSkeleton } from "@/components/Skeleton";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import LoginPrompt from "@/components/LoginPrompt";
import Chat from "./Chat";
import { TradeBar, TradeInfo } from "./TradeTop";
import { getCurrentUserId } from "@/lib/listings";
import { getTrade } from "@/lib/trades";
import { getLang } from "@/lib/i18n-server";
import { dict, type Dict } from "@/lib/i18n";

// チャットの定型文（押すと入力欄に入るだけ。直してから送れる）
function suggestionsFor(d: Dict, status: string, iAmBuyer: boolean) {
  const s = d.trade.suggestions;
  if (status === "completed") return [s.thanksDone];
  if (status !== "accepted") return [];
  return [s.hello, s.when, s.proposal, s.arrived, s.late, ...(iAmBuyer ? [s.received] : [])];
}

async function TradeDetail({ params }: Pick<PageProps<"/trades/[id]">, "params">) {
  const [userId, lang] = await Promise.all([getCurrentUserId(), getLang()]);
  if (!userId) return <LoginPrompt kind="trades" />;
  const d = dict(lang);

  const { id } = await params;
  const result = await getTrade(id);
  if (!result) notFound();
  const { trade: t, messages } = result;

  const iAmBuyer = t.buyer_id === userId;
  const other = (iAmBuyer ? t.seller?.nickname : t.buyer?.nickname) || d.common.someStudent;
  const canSend = t.status === "accepted" || t.status === "completed";
  return (
    <>
      {/* いつも上に見えている、どの本の取引かの帯 */}
      <TradeBar trade={t} iAmBuyer={iAmBuyer} other={other} d={d} lang={lang} />
      <Chat tradeId={t.id} userId={userId} initial={messages} canSend={canSend} suggestions={suggestionsFor(d, t.status, iAmBuyer)} top={<TradeInfo trade={t} iAmBuyer={iAmBuyer} userId={userId} d={d} />} />
    </>
  );
}

export default async function TradePage({ params }: PageProps<"/trades/[id]">) {
  const d = dict(await getLang());
  return (
    // 画面の高さぴったりの箱にして、ページ全体ではなくチャットの欄だけがスクロールするようにする
    // （高さ＝画面 − 上の帯 3.5rem − 下のメニューの分。パソコンは下のメニューがない。
    // --demo-bar はデモ版の帯の高さで、本番では 0）
    <main className="mx-auto flex h-[calc(100dvh_-_3.5rem_-_var(--demo-bar,_0px)_-_max(5rem,_4rem_+_env(safe-area-inset-bottom)))] w-full flex-col md:h-[calc(100dvh_-_3.5rem_-_var(--demo-bar,_0px))] md:max-w-2xl">
      <Link href="/trades" className="inline-block shrink-0 py-2 text-sm text-zinc-500">
        {d.trade.back}
      </Link>
      <Suspense fallback={<ListSkeleton rows={3} />}>
        <TradeDetail params={params} />
      </Suspense>
    </main>
  );
}
