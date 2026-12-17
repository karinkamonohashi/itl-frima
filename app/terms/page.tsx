import { getT } from "@/lib/i18n-server";

// 利用規約（案）。正式公開の前に、内容を見直すこと
export default async function TermsPage() {
  const t = await getT();
  return (
    <main className="mx-auto w-full pb-10 md:max-w-2xl">
      <p className="mt-4 rounded-lg bg-accent-100 px-3 py-2 text-xs text-accent-900 dark:bg-accent-900/50 dark:text-accent-100">
        {t.terms.draftNote}
      </p>
      <h1 className="mt-4 text-[17px] font-bold md:text-2xl">{t.terms.title}</h1>
      {t.terms.sections.map(([title, items], i) => (
        <section key={title} className="mt-6">
          <h2 className="text-base font-bold">
            {t.terms.article(i + 1, title)}
          </h2>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </section>
      ))}
    </main>
  );
}
