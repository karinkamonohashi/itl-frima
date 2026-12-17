import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import BookCover from "@/components/BookCover";
import LoginPrompt from "@/components/LoginPrompt";
import MeetMap from "@/components/MeetMap";
import WantButton from "./WantButton";
import DeleteButton from "./DeleteButton";
import { findSpotByName } from "@/lib/meet-spots";
import { coverColor, formatPrice, getCurrentUserId, getListing, timeAgo } from "@/lib/listings";
import { findMyActiveTrade, listTradesForListing } from "@/lib/trades";

async function Detail({ params }: Pick<PageProps<"/listings/[id]">, "params">) {
  const userId = await getCurrentUserId();
  if (!userId) return <LoginPrompt />;

  const { id } = await params;
  const l = await getListing(id);
  if (!l) notFound();

  const isMine = l.seller_id === userId;
  const [myTradeId, sellerTrades] = await Promise.all([
    isMine ? null : findMyActiveTrade(l.id, userId),
    isMine ? listTradesForListing(l.id) : [],
  ]);
  const spot = findSpotByName(l.meet_place);
  const rows: [string, string | null][] = [
    ["授業", l.course],
    ["先生", l.professor],
    ["分野", l.category],
    ["著者", l.author],
    ["ISBN", l.isbn],
    ["状態", l.condition],
    ["受け渡し", l.meet_place],
  ];
  const sellerName = l.seller?.nickname || "iTL の学生";

  return (
    <>
      <div className="mt-3 grid gap-6 sm:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
        <div className="mx-auto w-48 sm:w-full">
          <BookCover title={l.title} color={coverColor(l.id)} size="lg" />
        </div>

        <div>
          <h1 className="text-xl font-bold leading-snug">{l.title}</h1>
          <p className="mt-2 text-3xl font-black text-emerald-800 dark:text-emerald-400">{formatPrice(l.price)}</p>
          <p className="mt-1 text-xs text-zinc-500">{timeAgo(l.created_at)}に出品</p>

          <dl className="mt-4 divide-y divide-zinc-200 border-y border-zinc-200 text-sm dark:divide-zinc-800 dark:border-zinc-800">
            {rows
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="flex gap-4 py-2.5">
                  <dt className="w-20 shrink-0 text-zinc-500">{k}</dt>
                  <dd className="min-w-0 break-words">{v}</dd>
                </div>
              ))}
          </dl>

          {spot && (
            <div className="mt-4">
              <h2 className="text-sm font-bold">受け渡し場所：{l.meet_place}</h2>
              <p className="mb-2 text-xs text-zinc-500">{spot.hint}</p>
              <MeetMap selected={l.meet_place} />
            </div>
          )}

          {l.description && (
            <>
              <h2 className="mt-5 text-sm font-bold">出品者のコメント</h2>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed">{l.description}</p>
            </>
          )}

          <div className="mt-5 flex items-center gap-3 rounded-lg bg-zinc-100 p-3 dark:bg-zinc-900">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-700 font-bold text-white">
              {sellerName.slice(0, 1)}
            </div>
            <div className="text-sm">
              <p className="font-bold">
                {sellerName}
                {isMine && <span className="ml-2 text-xs font-normal text-zinc-500">（あなた）</span>}
              </p>
              {l.seller?.grade && <p className="text-zinc-500">{l.seller.grade}</p>}
            </div>
          </div>

          {isMine && (
            <div className="mt-6">
              <DeleteButton id={l.id} />
            </div>
          )}
        </div>
      </div>

      <WantButton
        listingId={l.id}
        status={l.status}
        isMine={isMine}
        myTradeId={myTradeId}
        requestCount={sellerTrades.filter((t) => t.status === "requested").length}
      />
    </>
  );
}

export default function ListingPage({ params }: PageProps<"/listings/[id]">) {
  return (
    <main className="pb-28">
      <Link href="/" className="mt-3 inline-block text-sm text-zinc-500">
        ← 一覧へ
      </Link>
      <Suspense fallback={<div className="h-96" />}>
        <Detail params={params} />
      </Suspense>
    </main>
  );
}
