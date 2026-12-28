import Link from "next/link";
import LogoMark from "./LogoMark";
import { getT } from "@/lib/i18n-server";

// ログインしていない人に見せる案内。
// ホームなど（kind なし）では、はじめて来た人向けに、使い方の流れも3つだけ見せる
export default async function LoginPrompt({ kind }: { kind?: "likes" | "trades" | "edit" }) {
  const t = await getT();
  const message = kind === "likes" ? t.login.promptLikes : kind === "trades" ? t.login.promptTrades : kind === "edit" ? t.login.promptEdit : t.login.promptDefault;
  const how = t.welcome.how;
  const steps = kind ? [] : [how[0], how[2], how[4]]; // 出品 → 取引スタート → 受け渡し
  return (
    <div className="mx-auto mt-6 max-w-md pb-6">
      {/* [word-break:auto-phrase]：日本語を、ことばの切れ目で折り返す（対応しているブラウザだけ） */}
      <div className="rounded-3xl bg-zinc-50 px-6 pb-7 pt-9 text-center [word-break:auto-phrase] dark:bg-zinc-900/60">
        <LogoMark className="mx-auto h-16 w-16 drop-shadow-lg" />
        <p className="mt-5 text-xl font-bold leading-snug">{t.login.promptTitle}</p>
        <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{message}</p>
        <Link
          href="/login"
          className="mx-auto mt-6 flex h-12 w-full max-w-xs items-center justify-center rounded-xl bg-brand-700 px-6 text-[15px] font-bold text-white transition hover:bg-brand-800 active:scale-[0.99] dark:bg-brand-400 dark:text-brand-950 dark:hover:bg-brand-300"
        >
          {t.common.loginWithUni}
        </Link>
        <Link href="/guide" className="mt-2 inline-flex h-11 items-center text-xs text-zinc-600 underline underline-offset-2 dark:text-zinc-400">
          {t.login.firstTime}
        </Link>
      </div>
      {steps.length > 0 && (
        <ol className="mt-6 space-y-4 px-2">
          {steps.map(([icon, title, body]) => (
            <li key={title} className="flex gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xl dark:bg-zinc-800" aria-hidden>
                {icon}
              </span>
              <div>
                <p className="text-sm font-bold">{title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
