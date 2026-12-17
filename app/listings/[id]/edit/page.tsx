import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import LoginPrompt from "@/components/LoginPrompt";
import { DetailSkeleton } from "@/components/Skeleton";
import { getCurrentUserId, getListing } from "@/lib/listings";
import ListingForm from "@/app/sell/ListingForm";
import { updateListing } from "@/app/sell/actions";

async function EditForm({ params }: Pick<PageProps<"/listings/[id]/edit">, "params">) {
  const userId = await getCurrentUserId();
  if (!userId) return <LoginPrompt message="編集するには、大学アカウントでログインしてください。" />;

  const { id } = await params;
  const l = await getListing(id);
  if (!l || l.seller_id !== userId) notFound();

  if (l.status !== "open" && l.status !== "hidden") {
    return (
      <p className="mt-6 rounded-lg bg-surface p-4 text-sm ring-1 ring-zinc-200 dark:ring-zinc-800">
        取引中・取引済みの教科書は編集できません。
      </p>
    );
  }

  return (
    <ListingForm
      action={updateListing.bind(null, l.id)}
      initial={{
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
      }}
      submitLabel="変更を保存する"
      pendingLabel="保存しています…"
    />
  );
}

export default function EditListingPage({ params }: PageProps<"/listings/[id]/edit">) {
  return (
    <main className="mx-auto w-full pb-8 md:max-w-2xl">
      <Suspense fallback={<DetailSkeleton />}>
        <BackLink params={params} />
      </Suspense>
      <h1 className="mt-2 text-[17px] font-bold md:text-2xl">出品を編集する</h1>
      <Suspense fallback={<DetailSkeleton />}>
        <EditForm params={params} />
      </Suspense>
    </main>
  );
}

async function BackLink({ params }: Pick<PageProps<"/listings/[id]/edit">, "params">) {
  const { id } = await params;
  return (
    <Link href={`/listings/${id}`} className="mt-3 inline-block text-sm text-zinc-500">
      ← 商品ページに戻る
    </Link>
  );
}
