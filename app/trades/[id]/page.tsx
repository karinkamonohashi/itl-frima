import Link from "next/link";
import { PaymentSteps } from "@/components/PaymentGuide";
import ThanksBox from "./ThanksBox";
import { ListSkeleton } from "@/components/Skeleton";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import BookCover from "@/components/BookCover";
import LoginPrompt from "@/components/LoginPrompt";
import MeetMap from "@/components/MeetMap";
import Chat from "./Chat";
import TradeActions from "./TradeActions";
import { findSpotByName } from "@/lib/meet-spots";
import { coverColor, formatPrice, getCurrentUserId } from "@/lib/listings";
import { getTrade, statusLabel } from "@/lib/trades";

// 状態ごとの「次にやること」の説明
function guide(status: string, iAmBuyer: boolean, myDone: boolean) {
  if (status === "requested")
    return iAmBuyer ? "出品者の承認を待っています。承認されるとチャットできます。" : "承認すると、ほかの人のリクエストは自動でお断りになります。";
  if (status === "accepted")
    return myDone
      ? "相手が「受け渡し済み」を押すと取引完了です。"
      : "チャットで日時を決めて、学内で手渡ししましょう。終わったら下のボタンを押してください。";
  if (status === "completed") return "取引が完了しました。ありがとうございました！";
  if (status === "declined") return iAmBuyer ? "今回は見送られました。" : "このリクエストはお断りしました。";
  return "この取引は中止されました。";
}

// チャットの定型文（押すと入力欄に入るだけ。直してから送れる）
function suggestionsFor(status: string, iAmBuyer: boolean, place?: string) {
  if (status === "completed") return ["ありがとうございました！"];
  if (status !== "accepted") return [];
  return [
    "よろしくお願いします！",
    "何曜日の何限のあとなら空いてますか？",
    `◯曜の◯限のあと、${place ?? "いつもの場所"}でどうですか？`,
    "着きました！",
    "少し遅れます、すみません！",
    ...(iAmBuyer ? ["受け取りました、ありがとうございます！"] : []),
  ];
}

async function TradeDetail({ params }: Pick<PageProps<"/trades/[id]">, "params">) {
  const userId = await getCurrentUserId();
  if (!userId) return <LoginPrompt message="やりとりを見るには、大学アカウントでログインしてください。" />;

  const { id } = await params;
  const result = await getTrade(id);
  if (!result) notFound();
  const { trade: t, messages } = result;

  const iAmBuyer = t.buyer_id === userId;
  const myDone = iAmBuyer ? t.buyer_done : t.seller_done;
  const other = (iAmBuyer ? t.seller?.nickname : t.buyer?.nickname) || "iTL の学生";
  const spot = t.listing ? findSpotByName(t.listing.meet_place) : undefined;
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
              {formatPrice(t.listing.price)}・{iAmBuyer ? "出品者" : "買い手"}：{other}
            </p>
          </div>
        </Link>
      )}

      <div className="mt-4 rounded-xl border border-brand-200 bg-brand-50 p-4 dark:border-brand-900 dark:bg-brand-950/40">
        <p className="font-bold text-brand-900 dark:text-brand-200">{statusLabel(t, iAmBuyer)}</p>
        <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">{guide(t.status, iAmBuyer, myDone)}</p>
        {t.status === "accepted" && (
          <p className="mt-2 text-xs text-zinc-500">
            受け渡し済み：あなた {myDone ? "✓" : "—"} ／ 相手 {(iAmBuyer ? t.seller_done : t.buyer_done) ? "✓" : "—"}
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

      {spot && t.listing && (t.status === "accepted" || t.status === "requested") && (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-bold">受け渡し場所の希望：{t.listing.meet_place}</summary>
          <div className="mt-2">
            <MeetMap selected={t.listing.meet_place} />
          </div>
        </details>
      )}

      <h2 className="mb-2 mt-6 text-sm font-bold">チャット</h2>
      <Chat tradeId={t.id} userId={userId} initial={messages} canSend={canSend} suggestions={suggestionsFor(t.status, iAmBuyer, t.listing?.meet_place)} />
      <p className="mt-4 text-xs text-zinc-500">
        LINE などの連絡先の交換はおすすめしません。受け渡しは人の多い時間・場所で。
      </p>
    </>
  );
}

export default function TradePage({ params }: PageProps<"/trades/[id]">) {
  return (
    <main className="mx-auto w-full pb-8 md:max-w-2xl">
      <Link href="/trades" className="mt-3 inline-block text-sm text-zinc-500">
        ← やりとり一覧へ
      </Link>
      <Suspense fallback={<ListSkeleton rows={3} />}>
        <TradeDetail params={params} />
      </Suspense>
    </main>
  );
}
