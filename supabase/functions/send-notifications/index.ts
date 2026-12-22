// 郵便屋さん：5分ごとに呼ばれて、たまったお知らせを大学のメールに送る。
// ・呼ぶのはデータベースの時計（pg_cron）。合言葉（secret）が合わないと何も渡されない
// ・送り主は通知専用の Gmail。アドレスとアプリ パスワードは Edge Function の Secrets に入れてある
//   （GMAIL_USER / GMAIL_APP_PASSWORD。コードや GitHub には書かない）
// ・Gmail の 587 番は Supabase で使えないので、465 番（最初から暗号化する方式）で送る
import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.16";

const APP_URL = "https://wauwaukyoukasho.vercel.app";
const BRAND = "iTLフリマ";

type Item = { kind: "trade" | "comment"; ref: string; title: string; what?: string | null; who?: string | null };
type Batch = { ids: number[]; email: string; items: Item[] };

// 1件ぶんの文（だれが・何をしたか）。リンクだけのメールは迷惑メールに入りやすいので、中身も書く
function line(i: Item) {
  const who = i.who ? `${i.who}さん` : "相手";
  const t = `「${i.title || "出品"}」`;
  switch (i.what) {
    case "request":
      return `${who}から${t}に購入リクエストが届きました`;
    case "accepted":
      return `${who}が${t}のリクエストを承認しました`;
    case "declined":
      return `${t}のリクエストは承認されませんでした`;
    case "message":
      return `${who}から${t}の取引でメッセージが届きました`;
    case "handed":
      return `${who}が${t}を受け渡し済みにしました`;
    case "completed":
      return `${t}の取引が完了しました`;
    case "cancelled":
      return i.who ? `${who}が${t}の取引を中止しました` : `${t}の取引が中止されました`;
    case "comment":
      return `${who}が${t}にコメントしました`;
    case "reply":
      return `${t}の出品者がコメントに返信しました`;
    default:
      return `${t}に新しいお知らせがあります`;
  }
}

function mail(items: Item[]) {
  const lines = items.map(line);
  // 1件なら、その中身をそのまま件名に。何件かあれば件数を
  const subject = lines.length === 1 ? `【${BRAND}】${lines[0]}` : `【${BRAND}】お知らせが${lines.length}件あります`;
  const text = [
    `${BRAND}からのお知らせです。`,
    "",
    ...lines.map((l) => `・${l}`),
    "",
    "くわしくはこちら：",
    `${APP_URL}/notifications`,
    "",
    "――",
    `このメールは、${BRAND}で「お知らせをメールで受け取る」をオンにしている方にお送りしています。送信専用のため、返信はできません。`,
    "メールを止めるには：マイページ →「お知らせメールの設定」でオフにしてください。",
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
