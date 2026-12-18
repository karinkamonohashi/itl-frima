import ListingForm from "./ListingForm";
import { createListing } from "./actions";
import { getT } from "@/lib/i18n-server";

export default async function SellPage() {
  const t = await getT();
  return (
    <main className="mx-auto w-full pb-8 md:max-w-2xl">
      <h1 className="mt-4 text-[17px] font-bold md:text-2xl">{t.sell.title}</h1>
      <ListingForm action={createListing} />
    </main>
  );
}
