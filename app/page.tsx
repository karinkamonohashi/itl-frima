import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

async function logout() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

// ログイン状態の表示（Cookie を読むので Suspense で囲み、ここだけリクエストごとに描画する）
async function AuthStatus() {
  let email: string | undefined;
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    email = data?.claims?.email as string | undefined;
  }

  return email ? (
    <div className="flex flex-col items-center gap-3">
      <p className="rounded-lg bg-emerald-100 px-4 py-2 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100">
        ログイン中：{email}
      </p>
      <form action={logout}>
        <button className="text-sm text-zinc-500 underline">ログアウト</button>
      </form>
    </div>
  ) : (
    <Link
      href="/login"
      className="rounded-full bg-zinc-900 px-6 py-3 text-white dark:bg-white dark:text-zinc-900"
    >
      ログイン
    </Link>
  );
}

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      <h1 className="text-3xl font-bold">わうわう教科書</h1>
      <p className="max-w-md text-lg text-zinc-600 dark:text-zinc-400">
        中央大学の学生同士で、教科書を譲り合ったり売り買いしたりできるサービスです。
      </p>

      <Suspense fallback={<div className="h-12" />}>
        <AuthStatus />
      </Suspense>

      <p className="rounded-full bg-amber-100 px-4 py-1 text-sm text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">
        ただいま準備中です
      </p>
      <footer className="mt-12 text-xs text-zinc-500">
        ※ 中央大学とは関係のない、学生による非公式サービスです。
      </footer>
    </main>
  );
}
