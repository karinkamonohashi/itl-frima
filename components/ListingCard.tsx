import Link from "next/link";
import BookCover from "./BookCover";
import { coverColor, formatPrice, type Listing } from "@/lib/listings";

export default function ListingCard({ l }: { l: Listing }) {
  return (
    <Link href={`/listings/${l.id}`} className="group block">
      <div className="relative">
        <BookCover title={l.title} color={coverColor(l.id)} />
        <span className="absolute bottom-2 left-2 rounded-full bg-black/70 px-2 py-0.5 text-sm font-bold text-white">
          {formatPrice(l.price)}
        </span>
        {l.status !== "open" && (
          <span className="absolute left-0 top-0 rounded-br-md bg-zinc-900/85 px-2 py-1 text-xs font-bold text-white">
            {l.status === "sold" ? "SOLD" : l.status === "reserved" ? "取引中" : "非公開"}
          </span>
        )}
      </div>
      <p className="mt-1.5 line-clamp-2 text-sm font-medium leading-snug group-hover:underline">{l.title}</p>
      <p className="truncate text-xs text-zinc-500">
        {[l.course, l.professor].filter(Boolean).join("・") || "授業名なし"}
      </p>
    </Link>
  );
}
