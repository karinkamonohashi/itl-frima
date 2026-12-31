import Link from "next/link";
import { PaymentSteps } from "@/components/PaymentGuide";
import BookCover from "@/components/BookCover";
import ThanksBox from "./ThanksBox";
import TradeActions from "./TradeActions";
import TradeMenu from "./TradeMenu";
import { coverColor, formatPrice } from "@/lib/listings";
import { needsMyAction, type Trade } from "@/lib/trades";
import type { Dict, Lang } from "@/lib/i18n";

// 取引画面の上のほう：どの本の取引かの帯（いつも見える）と、チャットの上に出る「今やること」

// 今の状況をひとことで（見出しや説明文は重ねない）
function nowText(d: Dict, t: Trade, iAmBuyer: boolean) {
  const h = d.trade.help;
  const myDone = iAmBuyer ? t.buyer_done : t.seller_done;
  const theirDone = iAmBuyer ? t.seller_done : t.buyer_done;
  switch (t.status) {
    case "requested":
      return iAmBuyer ? h.requestedBuyer : h.requestedSeller;
    case "accepted":
      if (myDone) return h.acceptedDone;
      if (theirDone) return iAmBuyer ? h.otherGave : h.otherGot;
      return h.accepted;
    case "completed":
      return h.completed;
    case "declined":
      return iAmBuyer ? h.declinedBuyer : h.declinedSeller;
    default:
      return h.cancelled;
  }
}

// ⋯ メニューに「取引を中止する」を出すか
// （リクエスト段階の出品者には「お断りする」があるので出さない。同じ意味のボタンが2つになるため）
function canCancel(t: Trade, iAmBuyer: boolean) {
  return (t.status === "requested" && iAmBuyer) || t.status === "accepted";
}

export function TradeBar({ trade: t, iAmBuyer, other, d, lang }: { trade: Trade; iAmBuyer: boolean; other: string; d: Dict; lang: Lang }) {
  if (!t.listing) return null;
  return (
    <div className="flex shrink-0 items-center gap-1 rounded-lg bg-zinc-100 p-2 dark:bg-zinc-900">
      <Link href={`/listings/${t.listing.id}`} className="flex min-w-0 flex-1 items-center gap-3">
        <div className="w-8 shrink-0">
          <BookCover title="" color={coverColor(t.listing.id)} photo={t.listing.photos?.[0]} />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">{t.listing.title}</p>
          <p className="truncate text-xs text-zinc-500">
            {formatPrice(t.listing.price, lang)}{d.card.sep}{iAmBuyer ? d.trade.seller : d.trade.buyer}{lang === "en" ? ": " : "："}{other}
          </p>
        </div>
      </Link>
      {canCancel(t, iAmBuyer) && <TradeMenu trade={t} iAmBuyer={iAmBuyer} />}
    </div>
  );
}

export function TradeInfo({ trade: t, iAmBuyer, userId, d }: { trade: Trade; iAmBuyer: boolean; userId: string; d: Dict }) {
  const canSend = t.status === "accepted" || t.status === "completed";
  const active = t.status === "requested" || t.status === "accepted";

  // 状況のひとことと、今押すボタンだけ
  return (
    <div className="mb-3" data-guide={t.status === "completed" ? "completed" : undefined}>
      <div
        className={
          active
            ? "rounded-xl border border-brand-200 bg-brand-50 p-3 dark:border-brand-900 dark:bg-brand-950/40"
            : "rounded-xl bg-zinc-100 px-3 py-2 dark:bg-zinc-900"
        }
      >
        <p className={active ? "text-sm font-bold text-brand-900 dark:text-brand-200" : "text-sm text-zinc-600 dark:text-zinc-400"}>
          {nowText(d, t, iAmBuyer)}
        </p>
        {needsMyAction(t, userId) && (
          <div className="mt-2">
            <TradeActions trade={t} iAmBuyer={iAmBuyer} />
          </div>
        )}
      </div>

      {/* お礼を選ぶ欄は、受け取ったあとにだけ出す（受け渡し前はごちゃつくので） */}
      {t.listing && t.listing.price === 0 && canSend && (!iAmBuyer || t.buyer_done || t.status === "completed" || t.thanks_amount !== null) && (
        <ThanksBox tradeId={t.id} iAmBuyer={iAmBuyer} sent={t.thanks_amount} />
      )}

      {t.listing && t.status === "accepted" && (
        <PaymentSteps iAmBuyer={iAmBuyer} price={t.listing.price} payMethod={t.listing.pay_method} />
      )}
    </div>
  );
}
