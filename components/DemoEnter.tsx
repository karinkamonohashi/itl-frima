"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import LogoMark from "./LogoMark";
import { useT } from "./LangProvider";

// デモ版の入り口。大学のアカウントなしで、ボタン1つで「ゲスト」として入る（Supabase の匿名ログイン）。
// さわれる状態（取引・リクエスト・お知らせなど）は、入ったときに DB が作る（supabase/demo/guest.sql）。
// サーバーからではなくブラウザから呼ぶ：回数の制限が IP ごとなので、サーバーからだと全員で1つの枠になってしまう
export default function DemoEnter({ to }: { to?: string }) {
  const router = useRouter();
  const t = useT();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function enter() {
    setPending(true);
    setFailed(false);
    const { error } = await createClient().auth.signInAnonymously();
    if (error) {
      console.error("demo sign-in failed", error);
      setFailed(true);
      setPending(false);
      return;
    }
    if (to) router.replace(to);
    router.refresh();
  }

  return (
    <div className="mx-auto mt-10 max-w-md px-2 pb-6 text-center [word-break:auto-phrase]">
      <LogoMark className="mx-auto h-16 w-16" />
      <p className="mt-5 text-xl font-bold leading-snug">{t.demo.enterTitle}</p>
      <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{t.demo.enterLead}</p>
      <button
        type="button"
        onClick={enter}
        disabled={pending}
        className="mx-auto mt-6 flex h-12 w-full max-w-xs items-center justify-center rounded-lg bg-brand-700 px-6 text-base font-bold text-white disabled:opacity-60 dark:bg-brand-500 dark:text-zinc-950"
      >
        {pending ? t.demo.entering : t.demo.enter}
      </button>
      {failed && (
        <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-400">
          {t.demo.enterFailed}
        </p>
      )}
    </div>
  );
}
