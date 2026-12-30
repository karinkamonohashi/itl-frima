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
import { coverColor, getCurrentUserId, getListing, timeAgo } from "@/lib/listings";
import { getLang } from "@/lib/i18n-server";
import { dict, label } from "@/lib/i18n";
import { findMyActiveTrade, listTradesForListing } from "@/lib/trades";
import { listComments } from "@/lib/comments";
import Comments from "./Comments";

async function Detail({ params }: Pick<PageProps<"/listings/[id]">, "params">) {
  const [userId, lang] = await Promise.all([getCurrentUserId(), getLang()]);
  if (!userId) return <LoginPrompt />;
  const t = dict(lang);

  const { id } = await params;
  const l = await getListing(id);
  if (!l) notFound();

  const isMine = l.seller_id === userId;
  const [myTradeId, sellerTrades, likedIds, likeCounts, comments] = await Promise.all([
    isMine ? null : findMyActiveTrade(l.id, userId),
    isMine ? listTradesForListing(l.id) : [],
    isMine ? new Set<string>() : getMyLikedIds(),
    getLikeCounts([l.id]),
    listComments(l.id),
  ]);
  const likeCount = likeCounts.get(l.id) ?? 0;
  const statusPill =
    l.status === "open"
      ? { text: t.labels.status.open, cls: "bg-brand-100 text-brand-800 dark:bg-brand-900/60 dark:text-brand-200" }
      : l.status === "reserved"
        ? { text: t.labels.status.reserved, cls: "bg-zinc-600 text-white" }
        : l.status === "sold"
          ? { text: t.labels.status.sold, cls: "bg-sold text-white" }
          : { text: t.labels.status.hidden, cls: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300" };
  const rows: [string, string | null][] = [
    [t.detail.rows.course, l.course],
    [l.course ? t.detail.rows.title : t.detail.rows.itemName, l.title],
    [t.detail.rows.professor, l.professor],
    [t.detail.rows.bookRole, l.book_role ? t.labels.bookRole[l.book_role] : null],
    [t.detail.rows.category, label(t.labels.categories, l.category) || null],
    [t.detail.rows.condition, label(t.labels.conditions, l.condition)],
    [t.detail.rows.payMethod, l.price === 0 ? t.common.free : t.labels.payMethod[l.pay_method]],
  ];
  const sellerName = l.seller?.nickname || t.common.someStudent;

  return (
    <>
      {/* grid-cols-1：長い URL などがあっても、列を画面の幅より広げない */}
      <div className="mt-3 grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-12">
        <div className="mx-auto w-48 md:sticky md:top-20 md:w-full md:self-start">
          {l.photos?.length ? (
            <PhotoGallery photos={l.photos} title={l.title} />
          ) : (
            <BookCover title={l.title} color={coverColor(l.id)} size="lg" shape={l.course ? "book" : "square"} isBook={!!l.course} />
          )}
        </div>

        <div>
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              {/* 授業名が主役。教科書名はその下 */}
              {l.book_role && (
                <span className="mb-1 inline-block rounded bg-brand-100 px-1.5 py-0.5 text-xs font-bold text-brand-800 dark:bg-brand-900/60 dark:text-brand-200">
                  {t.labels.bookRole[l.book_role]}
                </span>
              )}
              <h1 className="break-words text-xl font-semibold md:text-2xl">{l.course ?? l.title}</h1>
              {l.course && <p className="mt-0.5 break-words text-sm text-zinc-600 dark:text-zinc-400">{l.title}</p>}
            </div>
            {isMine ? (
              <div className="flex shrink-0 flex-col items-center rounded-xl border border-zinc-300 px-3 py-1.5 text-xs text-zinc-600 dark:border-zinc-700 dark:text-zinc-300">
                <span className="text-base font-bold tabular-nums">{likeCount}</span>
                {t.detail.likes}
              </div>
            ) : (
              <LikeButton listingId={l.id} initialLiked={likedIds.has(l.id)} initialCount={likeCount} variant="full" />
            )}
          </div>
          <div className="mt-3 flex items-center gap-2">
            {l.price === 0 ? (
              <p className="text-2xl font-semibold text-accent-500">{t.common.free}</p>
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
            <h2 className="text-lg font-semibold md:text-xl">{t.detail.description}</h2>
            {l.description ? (
              <p className="mt-3 whitespace-pre-wrap break-words text-sm">{l.description}</p>
            ) : (
              <p className="mt-3 text-sm text-zinc-500">{t.detail.noDescription}</p>
            )}
            <p className="mt-3 text-xs text-zinc-500">{t.time.listed(timeAgo(l.created_at, lang))}</p>
          </section>

          <section className="mt-8">
            <h2 className="text-lg font-semibold md:text-xl">{t.detail.info}</h2>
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
            <h2 className="text-lg font-semibold md:text-xl">{t.detail.seller}</h2>
            <div className="mt-3 flex items-center gap-3 border-y border-zinc-200 py-3 dark:border-zinc-800">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-700 text-base font-semibold text-white">
                {sellerName.slice(0, 1)}
              </div>
              <div className="text-sm">
                <p className="font-semibold">
                  {sellerName}
                  {isMine && <span className="ml-2 text-xs font-normal text-zinc-500">（{t.common.you}）</span>}
                </p>
                {l.seller?.grade && <p className="text-xs text-zinc-500">{label(t.labels.grades, l.seller.grade)}</p>}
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
                  {t.detail.edit}
                </Link>
              )}
              {/* リクエスト中のときは押すと理由が出る。取引中・取引済みは DB でも消せないので、ボタンも出さない */}
              {(l.status === "open" || l.status === "hidden") && <DeleteButton id={l.id} />}
            </div>
          )}

          {/* コメント（質問）：メルカリと同じく、出品者の下に。みんなに見える */}
          <Comments
            listingId={l.id}
            userId={userId}
            sellerId={l.seller_id}
            canWrite={l.status === "open" || l.status === "reserved"}
            initial={comments}
          />
        </div>
      </div>

    </>
  );
}

async function BackLink() {
  const t = dict(await getLang());
  return (
    <Link href="/" className="mt-3 inline-block text-sm text-zinc-500">
      {t.detail.back}
    </Link>
  );
}

export default function ListingPage({ params }: PageProps<"/listings/[id]">) {
  return (
    <main className="mx-auto w-full pb-40 md:max-w-[1104px] md:pb-10">
      <BackLink />
      <Suspense fallback={<DetailSkeleton />}>
        <Detail params={params} />
      </Suspense>
    </main>
  );
}
