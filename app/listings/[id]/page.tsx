import Link from "next/link";
import { notFound } from "next/navigation";
import BookCover from "@/components/BookCover";
import WantButton from "./WantButton";
import MeetMap from "@/components/MeetMap";
import { findSpotByName } from "@/lib/meet-spots";
import { SAMPLE_LISTINGS, findListing, formatPrice } from "@/lib/sample-listings";

// サンプルの出品は数が決まっているので、ビルド時に全ページを作っておく
export async function generateStaticParams() {
  return SAMPLE_LISTINGS.map((l) => ({ id: l.id }));
}

export default async function ListingPage({ params }: PageProps<"/listings/[id]">) {
  const { id } = await params;
  const l = findListing(id);
  if (!l) notFound();

  const rows: [string, string][] = [
    ["授業", l.course],
    ["先生", l.professor],
    ["分野", l.category],
    ["著者", l.author],
    ["状態", l.condition],
    ["受け渡し", l.meetPlace],
  ];

  return (
    <main className="pb-28">
      <Link href="/" className="mt-3 inline-block text-sm text-zinc-500">
        ← 一覧へ
      </Link>

      <div className="mt-3 grid gap-6 sm:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
        <div className="mx-auto w-48 sm:w-full">
          <BookCover title={l.title} color={l.color} size="lg" />
        </div>

        <div>
          <h1 className="text-xl font-bold leading-snug">{l.title}</h1>
          <p className="mt-2 text-3xl font-black text-emerald-800 dark:text-emerald-400">
            {formatPrice(l.price)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">{l.postedAt}に出品</p>

          <dl className="mt-4 divide-y divide-zinc-200 border-y border-zinc-200 text-sm dark:divide-zinc-800 dark:border-zinc-800">
            {rows.map(([k, v]) => (
              <div key={k} className="flex gap-4 py-2.5">
                <dt className="w-20 shrink-0 text-zinc-500">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>

          {findSpotByName(l.meetPlace) && (
            <div className="mt-4">
              <h2 className="text-sm font-bold">受け渡し場所：{l.meetPlace}</h2>
              <p className="mb-2 text-xs text-zinc-500">{findSpotByName(l.meetPlace)?.hint}</p>
              <MeetMap selected={l.meetPlace} />
            </div>
          )}

          <h2 className="mt-5 text-sm font-bold">出品者のコメント</h2>
          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{l.description}</p>

          <div className="mt-5 flex items-center gap-3 rounded-lg bg-zinc-100 p-3 dark:bg-zinc-900">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-700 font-bold text-white">
              {l.seller.nickname.slice(0, 1)}
            </div>
            <div className="text-sm">
              <p className="font-bold">{l.seller.nickname}</p>
              <p className="text-zinc-500">
                {l.seller.grade}・★{l.seller.rating.toFixed(1)}・取引 {l.seller.trades}回
              </p>
            </div>
          </div>
        </div>
      </div>

      <WantButton status={l.status} />
    </main>
  );
}
