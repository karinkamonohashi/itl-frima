# テスト用の環境（練習用のお店）

本番を汚さずに、自由に出品・チャット・削除を試すための環境です。

| | 本番 | テスト用 |
|---|---|---|
| Supabase | `wauwaukyoukasho`（`jfhrqwhnmrextgzmdaqq`） | `itl-frima-dev`（`rnqtyskgczdqnnpuchqr`） |
| GitHub のブランチ | `main` | `dev` |
| サイト | https://wauwaukyoukasho.vercel.app | https://itl-frima-demo.vercel.app（デモ版） |
| メール通知 | 送る | **送らない**（郵便屋さんと5分ごとのタイマーは入れていない） |

- テスト用のデータベースには、本番と同じ設定（0001〜0023）を入れてあります。ただしメール送信に使う部分（`claim_notifications` / `release_notifications` / 合言葉 / pg_cron のタイマー）は入れていません。
- 無料プランなので、**1週間使わないと一時停止**します。Supabase の画面で「Restore」を押せば戻ります（データは消えません）。
- 新しいデータベースの変更は、**まずテスト用に入れて試し、大丈夫なら本番に入れる**順番にします。

## 最初に1回だけやる設定

### 1. Google Cloud：戻り先の URL を足す

1. Google Cloud Console →「API とサービス」→「認証情報」→ 本番で使っている OAuth クライアントを開く
2. 「承認済みのリダイレクト URI」に次を**追加**する（本番のものは消さない）
   `https://rnqtyskgczdqnnpuchqr.supabase.co/auth/v1/callback`
3. 保存

### 2. Supabase（テスト用）：Google ログインをオンにする

1. Supabase で `itl-frima-dev` を開く →「Authentication」→「Sign In / Providers」→「Google」
2. オンにして、Client ID と Client Secret を入れる（本番と同じ OAuth クライアントのもの）
   - Client Secret が見られない場合は、Google Cloud の同じクライアントで「シークレットを追加」して新しいものを使う（本番のシークレットは消さない）

### 3. Vercel：デモ版のサイトを、もう1つ作る

本番のサイトとは別に、テスト用のデータベースにつながる**デモ版のサイト**を作ります。友だちに触ってもらうときは、こちらの URL を送ります。

> `dev` ブランチの「プレビュー」の URL は、Vercel にログインしていない人は開けないことがあるので、別のサイトにします。

1. Vercel のトップ →「Add New…」→「Project」→ このリポジトリ（`wauwaukyoukasho`）の「Import」
2. Project Name：`itl-frima-demo`
3. 「Environment Variables」に次の3つを入れる

| Key | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://rnqtyskgczdqnnpuchqr.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_jzKO5hZyVZ8j-ZeIYgrySQ_4fWu-Aqr` |
| `NEXT_PUBLIC_DEMO` | `1` |

4. 「Deploy」を押す
5. できたら「Settings」→「Git」→「Production Branch」を `dev` にして保存 →「Deployments」で一番上の「…」→「Redeploy」
6. サイトの URL は `https://itl-frima-demo.vercel.app`（名前が使われていたら、Vercel が出す URL）

> この3つは、もともと公開しても大丈夫な値です（ブラウザに送られるもの）。
> `NEXT_PUBLIC_DEMO=1` にすると、画面の上に「お試し用のサイトです」という帯が出ます。

### 4. Supabase（テスト用）：サイトの URL を登録する

1. `itl-frima-dev` →「Authentication」→「URL Configuration」
2. Site URL：`https://itl-frima-demo.vercel.app`
3. Redirect URLs：`https://itl-frima-demo.vercel.app/**` を追加

### 5. テスト用アカウントを許可する（必要なら）

大学アカウント以外でログインしたいときは、Supabase（テスト用）の「Table Editor」→ `test_emails` に、そのメールアドレスを1行足す。

## デモ用のデータとボット（テスト用だけ）

友だちがひとりでも一通りさわれるように、テスト用のデータベースに次を入れてあります（本番には入れません。ファイルに安全装置があり、本番では止まります）。

| ファイル | 中身 |
|---|---|
| `supabase/demo/seed.sql` | デモの出品者5人（ログインはできない）と、出品13件・探しています3件・いいね・コメント |
| `supabase/demo/bot.sql` | デモの人の自動の返事。リクエストするとすぐ承認して、あいさつと待ち合わせの地図を送る。チャットに返事をする。受け渡し済みを押すと、相手も押して取引が終わる。自分が出品すると、いいねと「まだ購入できますか？」のコメントが来る |
| `supabase/demo/reset.sql` | デモのデータだけを消す。まっさらに戻すときは reset.sql → seed.sql の順に、Supabase（テスト用）の SQL Editor で実行する |

- デモの出品は、1回買われると売り切れのままになります。戻したいときは上の順で入れ直します。
- デモの人は `@demo.invalid` のアドレスで見分けています。
