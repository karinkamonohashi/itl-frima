// エラー画面と「見つかりません」画面で使う、同じ形のお知らせ
export default function ErrorNotice({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full py-16 text-center md:max-w-xl">
      <h1 className="text-xl font-bold">{title}</h1>
      <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">{body}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">{children}</div>
    </main>
  );
}

export const mainButton = "inline-flex h-11 items-center rounded-lg bg-brand-700 px-6 text-sm font-semibold text-white dark:bg-brand-500 dark:text-zinc-950";
export const subButton = "inline-flex h-11 items-center rounded-lg border border-zinc-300 px-6 text-sm font-semibold dark:border-zinc-700";
