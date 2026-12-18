"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ALLOWED_EMAIL_DOMAIN } from "@/lib/supabase/config";
import { useT } from "@/components/LangProvider";

// test = true のときは「大学アカウント優先」のヒントを外す（テスト用の Gmail などを選べるように）
export default function LoginButton({ test = false }: { test?: boolean }) {
  const [loading, setLoading] = useState(false);
  const t = useT();

  async function login() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        queryParams: test
          ? { prompt: "select_account" }
          : {
              hd: ALLOWED_EMAIL_DOMAIN, // 大学アカウントを優先して表示（ヒントにすぎない）
              prompt: "select_account",
            },
      },
    });
  }

  return (
    <button
      onClick={login}
      disabled={loading}
      className={
        test
          ? "h-11 rounded-lg border border-zinc-400 px-6 text-sm text-zinc-700 disabled:opacity-50 dark:text-zinc-300"
          : "h-11 rounded-lg bg-zinc-900 px-6 text-sm font-semibold text-white disabled:opacity-50 dark:bg-white dark:text-zinc-900"
      }
    >
      {loading ? t.login.moving : test ? t.login.testAccount : t.common.loginWithUni}
    </button>
  );
}
