import Link from "next/link";
import { Suspense } from "react";
import LoginButton from "./LoginButton";
import LogoMark from "@/components/LogoMark";
import { ALLOWED_EMAIL_DOMAIN, isSupabaseConfigured } from "@/lib/supabase/config";
import { getT } from "@/lib/i18n-server";

// URL の ?error=... を読んでメッセージを出す部分（リクエストごとに変わるので Suspense で囲む）
async function ErrorMessage({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const [{ error }, t] = await Promise.all([searchParams, getT()]);
  const errors: Record<string, string> = {
    domain: t.login.errDomain(ALLOWED_EMAIL_DOMAIN),
    no_code: t.login.errNoCode,
    exchange_failed: t.login.errExchange,
  };
  const message = typeof error === "string" ? errors[error] : undefined;
  if (!message) return null;
  return (
    <p className="rounded-xl bg-red-100 px-4 py-2.5 text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
      {message}
    </p>
  );
}

// /login?test=1 のときだけ、テスト用ログインのボタンを出す（ふだんの人には見せない）
async function TestLogin({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const [{ test }, t] = await Promise.all([searchParams, getT()]);
  if (test !== "1" || !isSupabaseConfigured) return null;
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-zinc-300 p-4 dark:border-zinc-700">
      <p className="text-xs text-zinc-500">{t.login.devOnly}</p>
      <LoginButton test />
    </div>
  );
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const t = await getT();
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-2 py-12">
      <div className="w-full max-w-sm rounded-3xl bg-zinc-50 px-6 pb-6 pt-9 text-center [word-break:auto-phrase] dark:bg-zinc-900/60">
        <LogoMark className="mx-auto h-16 w-16 drop-shadow-lg" />
        <h1 className="mt-5 text-2xl font-bold">{t.login.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{t.login.lead(ALLOWED_EMAIL_DOMAIN)}</p>
        <div className="mt-6 space-y-4">
          <Suspense>
            <ErrorMessage searchParams={searchParams} />
          </Suspense>
          {isSupabaseConfigured ? <LoginButton /> : <p className="text-sm text-zinc-500">{t.login.notConfigured}</p>}
          <Suspense>
            <TestLogin searchParams={searchParams} />
          </Suspense>
        </div>
        <Link href="/" className="mt-3 inline-flex h-11 items-center text-sm text-zinc-600 underline underline-offset-2 dark:text-zinc-400">
          {t.login.backToTop}
        </Link>
      </div>
      {/* 大学の公認ではないことを、ログインの前にも書いておく */}
      <p className="mt-6 max-w-sm text-center text-xs leading-relaxed text-zinc-500">{t.footer.unofficial}</p>
    </main>
  );
}
