"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ALLOWED_EMAIL_DOMAIN } from "@/lib/supabase/config";

export default function LoginButton() {
  const [loading, setLoading] = useState(false);

  async function login() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        queryParams: {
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
      className="rounded-full bg-zinc-900 px-6 py-3 text-white disabled:opacity-50 dark:bg-white dark:text-zinc-900"
    >
      {loading ? "移動中…" : "大学アカウントでログイン"}
    </button>
  );
}
