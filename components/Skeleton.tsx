// 読み込み中に出す「灰色の形」。何も出ないより、押した瞬間に画面が変わるほうが速く感じる
const box = "animate-pulse rounded-md bg-zinc-100 dark:bg-zinc-800/80";

export function GridSkeleton({ count = 12 }: { count?: number }) {
  return (
    // 並べ方は一覧（components/ListingCard の LISTING_GRID）と同じにする（読みこみ終わったときに形がずれないように）
    <div className="-mx-4 mt-4 grid grid-cols-3 gap-x-0.5 gap-y-3 sm:mx-0 sm:grid-cols-4 sm:gap-x-2 sm:gap-y-5 md:grid-cols-5 md:gap-x-6 md:gap-y-8 2xl:grid-cols-6" aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <div className={`${box} aspect-square rounded-lg`} />
          <div className={`${box} mx-1 mt-2 h-3.5 w-11/12 sm:mx-0`} />
          <div className={`${box} mx-1 mt-1.5 h-3 w-2/3 sm:mx-0`} />
        </div>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="mt-3 grid gap-6 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)]" aria-busy="true">
      <div className={`${box} mx-auto aspect-[3/4] w-48 md:w-full`} />
      <div>
        <div className={`${box} h-6 w-3/4`} />
        <div className={`${box} mt-3 h-9 w-32`} />
        <div className={`${box} mt-4 h-28 w-full`} />
      </div>
    </div>
  );
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="mt-4 space-y-3" aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className={`${box} h-16 w-12 shrink-0`} />
          <div className="flex-1">
            <div className={`${box} h-4 w-2/3`} />
            <div className={`${box} mt-2 h-3 w-1/2`} />
          </div>
        </div>
      ))}
    </div>
  );
}
