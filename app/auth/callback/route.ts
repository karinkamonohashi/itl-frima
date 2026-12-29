// Google でログインしたあとに戻ってくる場所。
// 受け取ったコードをログイン情報に交換し、大学アカウントかどうかを確認する。
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAllowedEmail } from "@/lib/supabase/config";
import { isDemo } from "@/lib/demo";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  // DB 側で登録を拒否されたとき（大学アカウント以外）は、Supabase がエラー付きで戻してくる
  const errorDescription = searchParams.get("error_description") ?? "";
  if (errorDescription.includes("Database error saving new user")) {
    return NextResponse.redirect(`${origin}/login?error=domain`);
  }

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=no_code`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(`${origin}/login?error=exchange_failed`);
  }

  // 大学アカウント以外はログアウトさせる
  // （DB 側でも登録そのものを拒否している。supabase/migrations/0001 を参照）
  // 大学メールでなくても、DB のテスト用名簿（0004）に入っていれば通す
  let allowed = isAllowedEmail(data.user?.email);
  if (!allowed) {
    const { data: ok } = await supabase.rpc("am_i_allowed");
    allowed = ok === true;
  }
  if (!allowed) {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/login?error=domain`);
  }

  if (isDemo) return NextResponse.redirect(`${origin}/`); // デモ版では案内を出さない

  // 初めての人（案内をまだ見ていない人）は、案内のページへ
  const { data: me } = await supabase
    .from("profiles")
    .select("onboarded_at")
    .eq("id", data.user!.id)
    .maybeSingle();
  if (me && !me.onboarded_at) return NextResponse.redirect(`${origin}/welcome`);

  return NextResponse.redirect(`${origin}/mypage`);
}
