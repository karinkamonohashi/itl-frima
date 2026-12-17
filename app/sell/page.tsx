import ListingForm from "./ListingForm";
import { createListing } from "./actions";

export default function SellPage() {
  return (
    <main className="mx-auto w-full pb-8 md:max-w-2xl">
      <h1 className="mt-4 text-[17px] font-bold md:text-2xl">教科書を出品する</h1>
      <ListingForm action={createListing} submitLabel="出品する" pendingLabel="出品しています…" />
    </main>
  );
}
