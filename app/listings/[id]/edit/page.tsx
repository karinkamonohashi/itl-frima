import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import LoginPrompt from "@/components/LoginPrompt";
import { DetailSkeleton } from "@/components/Skeleton";
import { getCurrentUserId, getListing } from "@/lib/listings";
import ListingForm from "@/app/sell/ListingForm";
import { updateListing } from "@/app/sell/actions";
import { getT } from "@/lib/i18n-server";

async function EditForm({ params }: Pick<PageProps<"/listings/[id]/edit">, "params">) {
  const [userId, t] = await Promise.all([getCurrentUserId(), getT()]);
  if (!userId) return <LoginPrompt kind="edit" />;

  const { id } = await params;
  const l = await getListing(id);
  if (!l || l.seller_id !== userId) notFound();

  if (l.status !== "open" && l.status !== "hidden") {
    return (
      <p className="mt-6 rounded-lg bg-surface p-4 text-sm ring-1 ring-zinc-200 dark:ring-zinc-800">
        {t.sell.editLocked}
      </p>
    );
  }

  const initial = {
    course: l.course,
    title: l.title,
    professor: l.professor,
    book_role: l.book_role,
    category: l.category,
    condition: l.condition,
    price: l.price,
    pay_method: l.pay_method,
    description: l.description,
    photos: l.photos ?? [],
  };
  // 一度開いた画面は裏に残り、欄には最初に開いたときの値が入ったままになる。
  // 保存されている内容が変わっていたら、key でフォームを作り直して、新しい値を入れる
  return <ListingForm key={JSON.stringify(initial)} action={updateListing.bind(null, l.id)} initial={initial} editing />;
}

export default async function EditListingPage({ params }: PageProps<"/listings/[id]/edit">) {
  const t = await getT();
  return (
    <main className="mx-auto w-full pb-8 md:max-w-2xl">
      <Suspense fallback={<DetailSkeleton />}>
        <BackLink params={params} />
      </Suspense>
      <h1 className="mt-2 text-[17px] font-bold md:text-2xl">{t.sell.editTitle}</h1>
      <Suspense fallback={<DetailSkeleton />}>
        <EditForm params={params} />
      </Suspense>
    </main>
  );
}

async function BackLink({ params }: Pick<PageProps<"/listings/[id]/edit">, "params">) {
  const [{ id }, t] = await Promise.all([params, getT()]);
  return (
    <Link href={`/listings/${id}`} className="mt-3 inline-block text-sm text-zinc-500">
      {t.sell.backToItem}
    </Link>
  );
}
