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
      ? { text: t.labels.status.open, cls: "bg-brand-100 text-brand-800 dark:bg-zinc-800 dark:text-brand-200" }
      : l.status === "reserved"
        ? { text: t.labels.status.reserved, cls: "bg-zinc-600 text-white" }
        : l.status === "sold"
          ? { text: t.labels.status.sold, cls: "bg-sold text-white" }
          : { text: t.labels.status.hidden, cls: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300" };
  const rows: [string, string | null][] = [
    [t.detail.rows.course, l.course],
    [t.detail.rows.title, l.title],
    [t.detail.rows.professor, l.professor],
    [t.detail.rows.bookRole, l.book_role ? t.labels.bookRole[l.book_role] : null],
    [t.detail.rows.category, label(t.labels.categories, l.category) || null],
    [t.detail.rows.condition, label(t.labels.conditions, l.condition)],
    [t.detail.rows.payMethod, l.price === 0 ? t.common.free : t.labels.payMethod[l.pay_method]],
  ];
  const sellerName = l.seller?.nickname || t.common.someStudent;

  // 見出しと区切り（説明・情報・出品者で同じ見た目にする）
  const h2 = "text-[17px] font-bold md:text-xl";
  const sec = "mt-7 border-t border-zinc-200 pt-6 dark:border-zinc-800";

  return (
    <>
      <div className="grid gap-5 md:mt-2 md:grid-cols-2 md:gap-12">
        {/* 写真（表紙）は、うすい灰色の台の上にのせて見せる。スマホでは画面の端まで */}
        <div className="-mx-4 bg-zinc-100 px-4 py-6 md:sticky md:top-20 md:mx-0 md:self-start md:rounded-2xl md:p-8 dark:bg-zinc-900">
          <div className="mx-auto w-56 md:w-full md:max-w-sm">
            {l.photos?.length ? (
              <PhotoGallery photos={l.photos} title={l.title} />
            ) : (
              <BookCover title={l.title} color={coverColor(l.id)} size="lg" />
            )}
          </div>
        </div>

        <div>
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              {/* 授業名が主役。教科書名はその下 */}
              {l.book_role && (
                <span className="mb-1.5 inline-block rounded bg-brand-100 px-1.5 py-0.5 text-xs font-bold text-brand-800 dark:bg-zinc-800 dark:text-brand-200">
                  {t.labels.bookRole[l.book_role]}
                </span>
              )}
              <h1 className="text-xl font-bold leading-snug md:text-2xl">{l.course ?? l.title}</h1>
              {l.course && <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{l.title}</p>}
            </div>
            {isMine ? (
              <div className="flex h-14 min-w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-zinc-300 px-3 text-xs text-zinc-600 dark:border-zinc-700 dark:text-zinc-300">
                <span className="text-base font-bold leading-tight tabular-nums">{likeCount}</span>
                {t.detail.likes}
              </div>
            ) : (
              <LikeButton listingId={l.id} initialLiked={likedIds.has(l.id)} initialCount={likeCount} variant="full" />
            )}
          </div>
          <div className="mt-3 flex items-center gap-2.5">
            {l.price === 0 ? (
              // 山吹色の文字は白い背景だと薄いので、明るい表示では濃い山吹色にする
              <p className="text-[28px] font-bold leading-none text-amber-700 dark:text-accent-400">{t.common.free}</p>
            ) : (
              <p className="flex items-baseline gap-0.5 leading-none">
                <span className="text-base font-bold">¥</span>
                <span className="text-[28px] font-bold tabular-nums">{l.price.toLocaleString()}</span>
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
          <section className={sec}>
            <h2 className={h2}>{t.detail.description}</h2>
            {l.description ? (
              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed">{l.description}</p>
            ) : (
              <p className="mt-3 text-sm text-zinc-500">{t.detail.noDescription}</p>
            )}
            <p className="mt-3 text-xs text-zinc-500">{t.time.listed(timeAgo(l.created_at, lang))}</p>
          </section>

          <section className={sec}>
            <h2 className={h2}>{t.detail.info}</h2>
            <dl className="mt-2 text-sm">
              {rows
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="flex gap-4 border-b border-zinc-100 py-3 last:border-b-0 dark:border-zinc-800/70">
                    <dt className="w-32 shrink-0 text-zinc-600 dark:text-zinc-400">{k}</dt>
                    <dd className="min-w-0 break-words font-semibold">{v}</dd>
                  </div>
                ))}
            </dl>
          </section>

          <section className={sec}>
            <h2 className={h2}>{t.detail.seller}</h2>
            <div className="mt-3 flex items-center gap-3 rounded-2xl bg-zinc-50 p-3 dark:bg-zinc-900">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-700 text-base font-bold text-white dark:bg-zinc-700">
                {sellerName.slice(0, 1)}
              </div>
              <div className="min-w-0 text-sm">
                <p className="truncate font-bold">
                  {sellerName}
                  {isMine && <span className="ml-2 text-xs font-normal text-zinc-500">（{t.common.you}）</span>}
                </p>
                {l.seller?.grade && <p className="text-xs text-zinc-500">{label(t.labels.grades, l.seller.grade)}</p>}
              </div>
            </div>
          </section>

          {isMine && (
            <div className="mt-6 flex flex-wrap items-center gap-4">
              {(l.status === "open" || l.status === "hidden") && (
                <Link
                  href={`/listings/${l.id}/edit`}
                  className="inline-flex h-11 items-center rounded-full border border-zinc-300 px-5 text-sm font-bold transition hover:bg-zinc-50 active:scale-[0.98] dark:border-zinc-700 dark:hover:bg-zinc-900"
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
    <Link href="/" className="inline-flex h-11 items-center text-sm text-zinc-600 dark:text-zinc-400">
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
