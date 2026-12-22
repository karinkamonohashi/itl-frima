import { Suspense } from "react";
import ListingForm from "./ListingForm";
import { createListing } from "./actions";
import { getT } from "@/lib/i18n-server";

// 「探しています」の「この教科書を出品する」から来たときは、?course=...&title=... が入っている
async function Form({ searchParams }: Pick<PageProps<"/sell">, "searchParams">) {
  const sp = await searchParams;
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : undefined);
  return <ListingForm action={createListing} prefill={{ course: str(sp.course, 60), title: str(sp.title, 100) }} />;
}

export default async function SellPage({ searchParams }: PageProps<"/sell">) {
  const t = await getT();
  return (
    <main className="mx-auto w-full pb-8 md:max-w-2xl">
      <h1 className="mt-4 text-[17px] font-bold md:text-2xl">{t.sell.title}</h1>
      <Suspense fallback={<ListingForm action={createListing} />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
