import Link from "next/link";

// 「まだありません」などの画面。まるい絵・ひとこと・次にできること（ボタンやリンク）を、まん中にそろえて出す
const ICONS = {
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </>
  ),
  heart: <path d="M12 20.5C12 20.5 3 15 3 8.8 3 6.1 5.1 4 7.7 4c1.8 0 3.3 1 4.3 2.4C13 5 14.5 4 16.3 4 18.9 4 21 6.1 21 8.8 21 15 12 20.5 12 20.5z" />,
  chat: <path d="M4 5h16v11H8l-4 4z" />,
  bell: (
    <>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </>
  ),
  book: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
      <path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5" />
    </>
  ),
};

export type EmptyIcon = keyof typeof ICONS;

export default function EmptyState({
  icon,
  children,
  className = "",
}: {
  icon: EmptyIcon;
  children: React.ReactNode; // ひとことと、その下のボタン・リンク
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-center rounded-2xl bg-zinc-50 px-6 py-10 text-center text-sm leading-relaxed text-zinc-600 [word-break:auto-phrase] dark:bg-zinc-900/60 dark:text-zinc-400 ${className}`}>
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white text-zinc-500 shadow-sm ring-1 ring-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700" aria-hidden>
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          {ICONS[icon]}
        </svg>
      </span>
      {children}
    </div>
  );
}

// 空の画面の中の、黒い大きめのボタン
export function EmptyAction({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="mt-5 flex h-11 w-full max-w-xs items-center justify-center rounded-full bg-brand-700 px-5 text-sm font-bold text-white transition active:scale-[0.98] dark:bg-brand-400 dark:text-brand-950"
    >
      <span className="truncate">{children}</span>
    </Link>
  );
}

// 空の画面の中の、文字だけのリンク
export function EmptyLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="mt-3 inline-flex min-h-11 items-center font-bold text-brand-700 underline underline-offset-2 dark:text-brand-300">
      {children}
    </Link>
  );
}
