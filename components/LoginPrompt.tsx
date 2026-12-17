import Link from "next/link";

// ログインしていない人に見せる案内
export default function LoginPrompt({ message = "教科書を見るには、大学アカウントでログインしてください。" }: { message?: string }) {
  return (
    <div className="mt-8 rounded-xl bg-emerald-50 p-6 text-center dark:bg-emerald-950/40">
      <p className="text-lg font-bold">国際情報学部の教科書を、学内で譲り合おう</p>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{message}</p>
      <Link
        href="/login"
        className="mt-5 inline-block rounded-full bg-emerald-700 px-6 py-3 font-bold text-white dark:bg-emerald-500 dark:text-zinc-950"
      >
        大学アカウントでログイン
      </Link>
    </div>
  );
}
