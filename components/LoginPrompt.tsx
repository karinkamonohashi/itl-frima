import Link from "next/link";

// ログインしていない人に見せる案内
export default function LoginPrompt({ message = "教科書を見るには、大学アカウントでログインしてください。" }: { message?: string }) {
  return (
    <div className="mt-8 rounded-xl bg-brand-50 p-6 text-center dark:bg-brand-950/40">
      <p className="text-lg font-bold">国際情報学部の教科書を、学内で譲り合おう</p>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{message}</p>
      <Link
        href="/login"
        className="mt-5 inline-block rounded-full bg-brand-700 px-6 py-3 font-bold text-white dark:bg-brand-500 dark:text-zinc-950"
      >
        大学アカウントでログイン
      </Link>
      <p className="mt-4 text-xs">
        <Link href="/guide" className="text-brand-700 underline dark:text-brand-400">
          はじめての人へ：使い方を見る
        </Link>
      </p>
    </div>
  );
}
