export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      <h1 className="text-3xl font-bold">わうわう教科書</h1>
      <p className="max-w-md text-lg text-zinc-600 dark:text-zinc-400">
        中央大学の学生同士で、教科書を譲り合ったり売り買いしたりできるサービスです。
      </p>
      <p className="rounded-full bg-amber-100 px-4 py-1 text-sm text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">
        ただいま準備中です
      </p>
      <footer className="mt-12 text-xs text-zinc-500">
        ※ 中央大学とは関係のない、学生による非公式サービスです。
      </footer>
    </main>
  );
}
