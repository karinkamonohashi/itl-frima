import Link from "next/link";
import { getT } from "@/lib/i18n-server";
import { isDemo } from "@/lib/demo";
import DemoEnter from "./DemoEnter";

// ログインしていない人に見せる案内
export default async function LoginPrompt({ kind }: { kind?: "likes" | "trades" | "edit" }) {
  if (isDemo) return <DemoEnter />;
  const t = await getT();
  const message = kind === "likes" ? t.login.promptLikes : kind === "trades" ? t.login.promptTrades : kind === "edit" ? t.login.promptEdit : t.login.promptDefault;
  return (
    <div className="mt-8 rounded-xl bg-brand-50 p-6 text-center dark:bg-brand-950/40">
      <p className="text-lg font-bold">{t.login.promptTitle}</p>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{message}</p>
      <Link
        href="/login"
        className="mt-5 inline-flex h-11 items-center rounded-lg bg-brand-700 px-6 text-sm font-semibold text-white dark:bg-brand-500 dark:text-zinc-950"
      >
        {t.common.loginWithUni}
      </Link>
      <p className="mt-4 text-xs">
        <Link href="/guide" className="text-brand-700 underline dark:text-brand-400">
          {t.login.firstTime}
        </Link>
      </p>
    </div>
  );
}
