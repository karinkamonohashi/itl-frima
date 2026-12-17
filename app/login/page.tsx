import Link from "next/link";
import { Suspense } from "react";
import LoginButton from "./LoginButton";
import { ALLOWED_EMAIL_DOMAIN, isSupabaseConfigured } from "@/lib/supabase/config";

const ERRORS: Record<string, string> = {
  domain: `@${ALLOWED_EMAIL_DOMAIN} のアカウントでログインしてください。`,
  no_code: "ログインが中断されました。もう一度お試しください。",
  exchange_failed: "ログインに失敗しました。もう一度お試しください。",
};

// URL の ?error=... を読んでメッセージを出す部分（リクエストごとに変わるので Suspense で囲む）
async function ErrorMessage({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { error } = await searchParams;
  const message = typeof error === "string" ? ERRORS[error] : undefined;
  if (!message) return null;
  return (
    <p className="rounded-lg bg-red-100 px-4 py-2 text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
      {message}
    </p>
  );
}

// /login?test=1 のときだけ、テスト用ログインのボタンを出す（ふだんの人には見せない）
async function TestLogin({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { test } = await searchParams;
  if (test !== "1" || !isSupabaseConfigured) return null;
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-zinc-300 p-4 dark:border-zinc-700">
      <p className="text-xs text-zinc-500">開発者用：テスト用名簿に入っているアドレスだけログインできます</p>
      <LoginButton test />
    </div>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">ログイン</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        中央大学の Google アカウント（@{ALLOWED_EMAIL_DOMAIN}）でログインします。
      </p>
      <Suspense>
        <ErrorMessage searchParams={searchParams} />
      </Suspense>
      {isSupabaseConfigured ? (
        <LoginButton />
      ) : (
        <p className="text-sm text-zinc-500">（Supabase の設定がまだです）</p>
      )}
      <Suspense>
        <TestLogin searchParams={searchParams} />
      </Suspense>
      <Link href="/" className="text-sm text-zinc-500 underline">
        トップへ戻る
      </Link>
    </main>
  );
}
