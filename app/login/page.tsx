import Link from "next/link";
import { Suspense } from "react";
import LoginButton from "./LoginButton";
import { ALLOWED_EMAIL_DOMAIN, isSupabaseConfigured } from "@/lib/supabase/config";
import { getT } from "@/lib/i18n-server";
import DemoEnter from "@/components/DemoEnter";
import { isDemo } from "@/lib/demo";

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
    <p className="rounded-lg bg-red-100 px-4 py-2 text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
      {message}
    </p>
  );
}

// /login?test=1 のときだけ、テスト用ログインのボタンを出す（ふだんの人には見せない）
async function TestLogin({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const [{ test }, t] = await Promise.all([searchParams, getT()]);
  if (test !== "1" || !isSupabaseConfigured) return null;
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-zinc-300 p-4 dark:border-zinc-700">
      <p className="text-xs text-zinc-500">{t.login.devOnly}</p>
      <LoginButton test />
    </div>
  );
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (isDemo) return <main><DemoEnter to="/" /></main>;
  const t = await getT();
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">{t.login.title}</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        {t.login.lead(ALLOWED_EMAIL_DOMAIN)}
      </p>
      <Suspense>
        <ErrorMessage searchParams={searchParams} />
      </Suspense>
      {isSupabaseConfigured ? (
        <LoginButton />
      ) : (
        <p className="text-sm text-zinc-500">{t.login.notConfigured}</p>
      )}
      <Suspense>
        <TestLogin searchParams={searchParams} />
      </Suspense>
      <Link href="/" className="text-sm text-zinc-500 underline">
        {t.login.backToTop}
      </Link>
    </main>
  );
}
