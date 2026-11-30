// Supabase の接続情報。値は .env.local（手元）と Vercel の環境変数に入れる。
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

// ログインを許可する大学メールのドメイン
export const ALLOWED_EMAIL_DOMAIN = "g.chuo-u.ac.jp";

export function isAllowedEmail(email: string | undefined | null) {
  return !!email && email.toLowerCase().endsWith(`@${ALLOWED_EMAIL_DOMAIN}`);
}
