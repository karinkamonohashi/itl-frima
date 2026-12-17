import Link from "next/link";
import { DetailSkeleton } from "@/components/Skeleton";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import BookCover from "@/components/BookCover";
import PhotoGallery from "@/components/PhotoGallery";
import LoginPrompt from "@/components/LoginPrompt";
import WantButton from "./WantButton";
import DeleteButton from "./DeleteButton";
import LikeButton from "@/components/LikeButton";
import { getLikeCounts, getMyLikedIds } from "@/lib/likes";
import { BOOK_ROLE_LABELS, PAY_METHOD_LABELS, coverColor, getCurrentUserId, getListing, timeAgo } from "@/lib/listings";
import { findMyActiveTrade, listTradesForListing } from "@/lib/trades";

async function Detail({ params }: Pick<PageProps<"/listings/[id]">, "params">) {
  const userId = await getCurrentUserId();
  if (!userId) return <LoginPrompt />;

  const { id } = await params;
  const l = await getListing(id);
  if (!l) notFound();

  const isMine = l.seller_id === userId;
  const [myTradeId, sellerTrades, likedIds, likeCounts] = await Promise.all([
    isMine ? null : findMyActiveTrade(l.id, userId),
    isMine ? listTradesForListing(l.id) : [],
    isMine ? new Set<string>() : getMyLikedIds(),
    getLikeCounts([l.id]),
  ]);
  const likeCount = likeCounts.get(l.id) ?? 0;
  const statusPill =
    l.status === "open"
      ? { text: "販売中", cls: "bg-brand-100 text-brand-800 dark:bg-brand-900/60 dark:text-brand-200" }
      : l.status === "reserved"
        ? { text: "取引中", cls: "bg-accent-100 text-accent-900 dark:bg-accent-900/50 dark:text-accent-100" }
        : l.status === "sold"
          ? { text: "SOLD", cls: "bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900" }
          : { text: "非公開", cls: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300" };
  const rows: [string, string | null][] = [
    ["授業名", l.course],
    ["教科書名", l.title],
    ["先生", l.professor],
    ["シラバス上の扱い", l.book_role ? BOOK_ROLE_LABELS[l.book_role] : null],
    ["分野", l.category],
    ["商品の状態", l.condition],
    ["支払い方法", l.price === 0 ? "無料" : PAY_METHOD_LABELS[l.pay_method]],
  ];
  const sellerName = l.seller?.nickname || "iTL の学生";

  return (
    <>
      <div className="mt-3 grid gap-6 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] md:gap-10">
        <div className="mx-auto w-48 md:sticky md:top-20 md:w-full md:self-start">
          {l.photos?.length ? (
            <PhotoGallery photos={l.photos} title={l.title} />
          ) : (
            <BookCover title={l.title} color={coverColor(l.id)} size="lg" />
          )}
        </div>

        <div>
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              {/* 授業名が主役。教科書名はその下 */}
              {l.book_role && (
                <span className="mb-1 inline-block rounded bg-brand-100 px-1.5 py-0.5 text-xs font-bold text-brand-800 dark:bg-brand-900/60 dark:text-brand-200">
                  {BOOK_ROLE_LABELS[l.book_role]}
                </span>
              )}
              <h1 className="text-xl font-semibold md:text-2xl">{l.course ?? l.title}</h1>
              {l.course && <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">{l.title}</p>}
            </div>
            {isMine ? (
              <div className="flex shrink-0 flex-col items-center rounded-xl border border-zinc-300 px-3 py-1.5 text-xs text-zinc-600 dark:border-zinc-700 dark:text-zinc-300">
                <span className="text-base font-bold tabular-nums">{likeCount}</span>
                いいね
              </div>
            ) : (
              <LikeButton listingId={l.id} initialLiked={likedIds.has(l.id)} initialCount={likeCount} variant="full" />
            )}
          </div>
          <div className="mt-3 flex items-center gap-2">
            {l.price === 0 ? (
              <p className="text-2xl font-semibold text-accent-500">無料</p>
            ) : (
              <p className="flex items-baseline gap-0.5">
                <span className="text-sm text-zinc-500">¥</span>
                <span className="text-2xl tabular-nums">{l.price.toLocaleString()}</span>
              </p>
            )}
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${statusPill.cls}`}>{statusPill.text}</span>
          </div>

          <WantButton
            listingId={l.id}
            status={l.status}
            isMine={isMine}
            myTradeId={myTradeId}
            requestCount={sellerTrades.filter((t) => t.status === "requested").length}
          />

          {/* メルカリと同じ順番：商品の説明 → 商品の情報 → 出品者 */}
          <section className="mt-8">
            <h2 className="text-lg font-semibold md:text-xl">商品の説明</h2>
            {l.description ? (
              <p className="mt-3 whitespace-pre-wrap break-words text-sm">{l.description}</p>
            ) : (
              <p className="mt-3 text-sm text-zinc-500">説明はありません。</p>
            )}
            <p className="mt-3 text-xs text-zinc-500">{timeAgo(l.created_at)}に出品</p>
          </section>

          <section className="mt-8">
            <h2 className="text-lg font-semibold md:text-xl">商品の情報</h2>
            <dl className="mt-3 border-t border-zinc-200 text-sm dark:border-zinc-800">
              {rows
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="flex gap-4 border-b border-zinc-200 py-3.5 dark:border-zinc-800">
                    <dt className="w-32 shrink-0 font-semibold">{k}</dt>
                    <dd className="min-w-0 break-words">{v}</dd>
                  </div>
                ))}
            </dl>
          </section>

          <section className="mt-8">
            <h2 className="text-lg font-semibold md:text-xl">出品者</h2>
            <div className="mt-3 flex items-center gap-3 border-y border-zinc-200 py-3 dark:border-zinc-800">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-700 text-base font-semibold text-white">
                {sellerName.slice(0, 1)}
              </div>
              <div className="text-sm">
                <p className="font-semibold">
                  {sellerName}
                  {isMine && <span className="ml-2 text-xs font-normal text-zinc-500">（あなた）</span>}
                </p>
                {l.seller?.grade && <p className="text-xs text-zinc-500">{l.seller.grade}</p>}
              </div>
            </div>
          </section>

          {isMine && (
            <div className="mt-6 flex flex-wrap items-start gap-4">
              {(l.status === "open" || l.status === "hidden") && (
                <Link
                  href={`/listings/${l.id}/edit`}
                  className="inline-flex h-9 items-center rounded-lg border border-zinc-300 px-4 text-sm font-semibold dark:border-zinc-700"
                >
                  ✏️ 編集する
                </Link>
              )}
              <DeleteButton id={l.id} />
            </div>
          )}
        </div>
      </div>

    </>
  );
}

export default function ListingPage({ params }: PageProps<"/listings/[id]">) {
  return (
    <main className="pb-40 md:pb-10">
      <Link href="/" className="mt-3 inline-block text-sm text-zinc-500">
        ← 一覧へ
      </Link>
      <Suspense fallback={<DetailSkeleton />}>
        <Detail params={params} />
      </Suspense>
    </main>
  );
}
