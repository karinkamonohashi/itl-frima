import { connection } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL, isSupabaseConfigured } from "@/lib/supabase/config";

// 本番のデータベースが止まらないようにするための、毎日の自動アクセス。
// Supabase の無料プランは、1週間ほどデータベースへのアクセスが少ないと一時停止する。
// Vercel の自動実行（vercel.json の crons）が毎日1回ここを呼んで、軽い読み込みを1回だけする。
// 中身は何も返さない。だれが呼んでも害はないが、Vercel 以外からは受け付けない（CRON_SECRET があるとき）。
export async function GET(req: Request) {
  await connection(); // 呼ばれるたびに動かす（作るときに1回だけ動いて終わり、にしない）

  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("unauthorized", { status: 401 });
  }
  if (!isSupabaseConfigured) return Response.json({ ok: false });

  const db = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
  // ログインしていないので、ルールで中身は読めない。それでもデータベースまでは届くので、アクセスとして数えられる
  await db.from("listings").select("id", { head: true, count: "exact" }).limit(1);
  return Response.json({ ok: true });
}
