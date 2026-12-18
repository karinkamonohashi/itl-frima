import Link from "next/link";
import { PaymentSteps } from "@/components/PaymentGuide";
import ThanksBox from "./ThanksBox";
import { ListSkeleton } from "@/components/Skeleton";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import BookCover from "@/components/BookCover";
import LoginPrompt from "@/components/LoginPrompt";
import Chat from "./Chat";
import TradeActions from "./TradeActions";
import { coverColor, formatPrice, getCurrentUserId } from "@/lib/listings";
import { getTrade, statusLabel } from "@/lib/trades";
import { getLang } from "@/lib/i18n-server";
import { dict, type Dict } from "@/lib/i18n";

// 状態ごとの「次にやること」の説明
function guide(d: Dict, status: string, iAmBuyer: boolean, myDone: boolean) {
  const h = d.trade.help;
  if (status === "requested") return iAmBuyer ? h.requestedBuyer : h.requestedSeller;
  if (status === "accepted") return myDone ? h.acceptedDone : h.accepted;
  if (status === "completed") return h.completed;
  if (status === "declined") return iAmBuyer ? h.declinedBuyer : h.declinedSeller;
  return h.cancelled;
}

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
  const myDone = iAmBuyer ? t.buyer_done : t.seller_done;
  const other = (iAmBuyer ? t.seller?.nickname : t.buyer?.nickname) || d.common.someStudent;
  const canSend = t.status === "accepted" || t.status === "completed";

  return (
    <>
      {t.listing && (
        <Link href={`/listings/${t.listing.id}`} className="mt-3 flex items-center gap-3 rounded-lg bg-zinc-100 p-3 dark:bg-zinc-900">
          <div className="w-10 shrink-0">
            <BookCover title="" color={coverColor(t.listing.id)} photo={t.listing.photos?.[0]} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{t.listing.title}</p>
            <p className="text-sm text-zinc-500">
              {formatPrice(t.listing.price, lang)}{d.card.sep}{iAmBuyer ? d.trade.seller : d.trade.buyer}{lang === "en" ? ": " : "："}{other}
            </p>
          </div>
        </Link>
      )}

      <div className="mt-4 rounded-xl border border-brand-200 bg-brand-50 p-4 dark:border-brand-900 dark:bg-brand-950/40">
        <p className="font-bold text-brand-900 dark:text-brand-200">{statusLabel(t, iAmBuyer, d)}</p>
        <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">{guide(d, t.status, iAmBuyer, myDone)}</p>
        {t.status === "accepted" && (
          <p className="mt-2 text-xs text-zinc-500">
            {d.trade.handedOver(myDone ? "✓" : "—", (iAmBuyer ? t.seller_done : t.buyer_done) ? "✓" : "—")}
          </p>
        )}
        <div className="mt-3">
          <TradeActions trade={t} iAmBuyer={iAmBuyer} />
        </div>
      </div>

      {t.listing && t.listing.price === 0 && (t.status === "accepted" || t.status === "completed") && (
        <ThanksBox tradeId={t.id} iAmBuyer={iAmBuyer} sent={t.thanks_amount} />
      )}

      {t.listing && t.status === "accepted" && (
        <PaymentSteps
          iAmBuyer={iAmBuyer}
          price={t.listing.price}
          payMethod={t.listing.pay_method}
        />
      )}

      <h2 className="mb-2 mt-6 text-lg font-semibold">{d.trade.chat}</h2>
      <Chat tradeId={t.id} userId={userId} initial={messages} canSend={canSend} suggestions={suggestionsFor(d, t.status, iAmBuyer)} />
      <p className="mt-4 text-xs text-zinc-500">
        {d.trade.safety}
      </p>
    </>
  );
}

export default async function TradePage({ params }: PageProps<"/trades/[id]">) {
  const d = dict(await getLang());
  return (
    <main className="mx-auto w-full pb-8 md:max-w-2xl">
      <Link href="/trades" className="mt-3 inline-block text-sm text-zinc-500">
        {d.trade.back}
      </Link>
      <Suspense fallback={<ListSkeleton rows={3} />}>
        <TradeDetail params={params} />
      </Suspense>
    </main>
  );
}
