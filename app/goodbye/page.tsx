import Link from "next/link";
import { getT } from "@/lib/i18n-server";

// 退会したあとに出すページ
export default async function GoodbyePage() {
  const t = await getT();
  return (
    <main className="mx-auto w-full py-16 text-center md:max-w-xl">
      <p className="text-5xl" aria-hidden>
        👋
      </p>
      <h1 className="mt-4 text-xl font-bold">{t.deleteAccount.doneTitle}</h1>
      <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">{t.deleteAccount.doneBody}</p>
      <Link href="/" className="mx-auto mt-6 flex h-12 w-full max-w-xs items-center justify-center rounded-xl bg-brand-700 text-[15px] font-bold text-white dark:bg-brand-400 dark:text-brand-950">
        {t.deleteAccount.toHome}
      </Link>
    </main>
  );
}
