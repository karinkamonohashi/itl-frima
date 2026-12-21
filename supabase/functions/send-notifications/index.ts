// 郵便屋さん：5分ごとに呼ばれて、たまったお知らせを大学のメールに送る。
// ・呼ぶのはデータベースの時計（pg_cron）。合言葉（secret）が合わないと何も渡されない
// ・送り主は通知専用の Gmail。アドレスとアプリ パスワードは Edge Function の Secrets に入れてある
//   （GMAIL_USER / GMAIL_APP_PASSWORD。コードや GitHub には書かない）
// ・Gmail の 587 番は Supabase で使えないので、465 番（最初から暗号化する方式）で送る
import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.16";

const APP_URL = "https://wauwaukyoukasho.vercel.app";
const BRAND = "iTLフリマ";

type Item = { kind: "trade" | "comment"; ref: string; title: string };
type Batch = { ids: number[]; email: string; items: Item[] };

function line(i: Item) {
  const name = i.title ? `「${i.title}」` : "教科書";
  if (i.kind === "trade") {
    return `・${name}の取引に、新しいメッセージがあります\n  ${APP_URL}/trades/${i.ref}`;
  }
  return `・${name}に、新しいコメントがあります\n  ${APP_URL}/listings/${i.ref}#comments`;
}

function mail(items: Item[]) {
  const subject = `【${BRAND}】新しいお知らせが${items.length}件あります`;
  const text = [
    `${BRAND}に、新しいお知らせが${items.length}件あります。`,
    "",
    ...items.map(line),
    "",
    "アプリを開いて確認してください。",
    "",
    "――",
    "このメールは送信専用です。返信してもお答えできません。",
    "メールを止めるには：マイページ →「プロフィールを編集」→「お知らせをメールで受け取る」をオフにしてください。",
    `${BRAND}（中央大学 国際情報学部の学生による非公式サービス）`,
  ].join("\n");
  return { subject, text };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  const user = Deno.env.get("GMAIL_USER");
  const pass = Deno.env.get("GMAIL_APP_PASSWORD");
  // 送り主の Gmail がまだ設定されていないときは、お知らせを受け取らずに帰る（箱の中身はそのまま残る）
  // 名前がまちがっているときに気づけるように、GMAIL で始まる設定の「名前だけ」を返す（中身は返さない）
  if (!user || !pass) {
    const names = Object.keys(Deno.env.toObject()).filter((k) => k.toUpperCase().includes("GMAIL"));
    return Response.json({ sent: 0, reason: "gmail not configured", found: names });
  }

  const { secret } = await req.json().catch(() => ({ secret: null }));
  if (typeof secret !== "string") return Response.json({ sent: 0 });

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const { data, error } = await db.rpc("claim_notifications", { p_secret: secret });
  if (error) {
    console.error("claim failed", error.message);
    return Response.json({ sent: 0 }, { status: 500 });
  }
  const batches = (data ?? []) as Batch[];
  if (!batches.length) return Response.json({ sent: 0 });

  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass: pass.replace(/\s+/g, "") }, // アプリ パスワードは「abcd efgh …」と空白入りで表示されるので、空白を取る
  });

  let sent = 0;
  for (const b of batches) {
    const { subject, text } = mail(b.items);
    try {
      await transport.sendMail({ from: { name: BRAND, address: user }, to: b.email, subject, text });
      sent++;
    } catch (e) {
      // 送れなかった分は箱に戻して、次の回にもう一度ためす（5回失敗したらあきらめる）
      console.error("send failed", e instanceof Error ? e.message : e);
      await db.rpc("release_notifications", { p_secret: secret, p_ids: b.ids });
    }
  }
  transport.close();
  return Response.json({ sent });
});
