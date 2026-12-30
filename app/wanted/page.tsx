import { Suspense } from "react";
import { ListSkeleton } from "@/components/Skeleton";
import LoginPrompt from "@/components/LoginPrompt";
import WantedCard from "@/components/WantedCard";
import { getCurrentUserId } from "@/lib/listings";
import { listWanted } from "@/lib/wanted";
import { getLang, getT } from "@/lib/i18n-server";
import WantedForm from "./WantedForm";

// ?course=...&title=... で来たら、書く欄に最初から入れておく（ホームで見つからなかったとき用）
async function Content({ searchParams }: Pick<PageProps<"/wanted">, "searchParams">) {
  const [userId, t, lang] = await Promise.all([getCurrentUserId(), getT(), getLang()]);
  if (!userId) return <LoginPrompt />;
  const sp = await searchParams;
  const str = (v: unknown) => (typeof v === "string" ? v.slice(0, 100) : undefined);
  const items = await listWanted();
  return (
    <>
      <div className="mt-4">
        <WantedForm course={str(sp.course)} title={str(sp.title)} />
      </div>
      <h2 className="mb-3 mt-8 text-lg font-semibold">{t.wanted.listTitle(items.length)}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-zinc-500">{t.wanted.empty}</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {items.map((w) => (
            <WantedCard key={w.id} w={w} userId={userId} t={t} lang={lang} />
          ))}
        </div>
      )}
    </>
  );
}

export default async function WantedPage({ searchParams }: PageProps<"/wanted">) {
  const t = await getT();
  return (
    <main className="mx-auto max-w-3xl py-6">
      <h1 className="text-xl font-bold">{t.wanted.title}</h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{t.wanted.lead}</p>
      <Suspense fallback={<ListSkeleton rows={3} />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
