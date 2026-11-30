// サーバー（Server Component / Route Handler / Server Action）で使う Supabase クライアント
// リクエストごとに毎回作り直すこと（使い回すと他人のログイン情報が混ざる危険がある）
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Server Component からは Cookie を書き込めない。
          // ログイン状態の更新は proxy.ts が担当するので、ここでは無視してよい。
        }
      },
    },
  });
}
