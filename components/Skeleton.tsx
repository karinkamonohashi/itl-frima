// 読み込み中に出す「灰色の形」。何も出ないより、押した瞬間に画面が変わるほうが速く感じる
const box = "animate-pulse rounded-md bg-zinc-200 dark:bg-zinc-800";

export function GridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="mt-4 grid grid-cols-3 gap-x-1 gap-y-4 sm:grid-cols-4 sm:gap-x-3 md:grid-cols-5 md:gap-x-6 md:gap-y-6" aria-label="読み込み中">
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <div className={`${box} aspect-[3/4]`} />
          <div className={`${box} mt-2 h-3.5 w-11/12`} />
          <div className={`${box} mt-1.5 h-3 w-2/3`} />
        </div>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="mt-3 grid gap-6 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)]" aria-label="読み込み中">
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
    <div className="mt-4 space-y-3" aria-label="読み込み中">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex gap-3">
          <div className={`${box} h-16 w-12`} />
          <div className="flex-1">
            <div className={`${box} h-4 w-2/3`} />
            <div className={`${box} mt-2 h-3 w-1/2`} />
          </div>
        </div>
      ))}
    </div>
  );
}
