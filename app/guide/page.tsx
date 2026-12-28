import Link from "next/link";
import { getT } from "@/lib/i18n-server";

// 使い方ガイド（仮）。ログインしていなくても読める
export default async function GuidePage() {
  const t = await getT();
  return (
    <main className="mx-auto w-full pb-10 md:max-w-2xl">
      <p className="mt-4 inline-block rounded-full bg-accent-100 px-2 py-0.5 text-xs text-accent-900 dark:bg-accent-900/50 dark:text-accent-100">
        {t.guide.draft}
      </p>
      <h1 className="mt-2 text-[17px] font-bold md:text-2xl">{t.guide.title}</h1>
      <ol className="mt-4 space-y-3">
        {t.guide.steps.map((s, i) => (
          <li key={i} className="flex gap-3 rounded-2xl bg-surface p-4 ring-1 ring-zinc-200 dark:ring-zinc-800">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-700 text-sm font-bold text-white dark:bg-brand-400 dark:text-brand-950">
              {i + 1}
            </span>
            <div>
              <p className="font-bold">{s.title}</p>
              <p className="mt-0.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <h2 className="mt-8 text-[17px] font-bold md:text-xl">{t.guide.faqTitle}</h2>
      <dl className="mt-2 divide-y divide-zinc-200 dark:divide-zinc-800">
        {t.guide.faq.map(([q, a]) => (
          <div key={q} className="py-3">
            <dt className="text-sm font-bold">Q. {q}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{a}</dd>
          </div>
        ))}
      </dl>

      <Link href="/terms" className="mt-4 inline-flex h-11 items-center text-sm font-bold text-brand-700 underline underline-offset-2 dark:text-brand-300">
        {t.guide.readTerms}
      </Link>
    </main>
  );
}
