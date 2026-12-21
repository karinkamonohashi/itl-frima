# テスト用の環境（練習用のお店）

本番を汚さずに、自由に出品・チャット・削除を試すための環境です。

| | 本番 | テスト用 |
|---|---|---|
| Supabase | `wauwaukyoukasho`（`jfhrqwhnmrextgzmdaqq`） | `itl-frima-dev`（`rnqtyskgczdqnnpuchqr`） |
| GitHub のブランチ | `main` | `dev` |
| サイト | https://wauwaukyoukasho.vercel.app | Vercel が作る `dev` ブランチ用の URL |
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

### 3. Supabase（テスト用）：サイトの URL を登録する

1. 「Authentication」→「URL Configuration」
2. Site URL：テスト用サイトの URL（下の 4 で確認したもの）
3. Redirect URLs：テスト用サイトの URL の後ろに `/**` をつけたものを追加

### 4. Vercel：`dev` ブランチのときだけテスト用につなぐ

1. Vercel → プロジェクト →「Settings」→「Environment Variables」
2. 次の2つを追加する。**Environment は「Preview」だけ**にチェックし、ブランチに `dev` を指定する

| Key | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://rnqtyskgczdqnnpuchqr.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_jzKO5hZyVZ8j-ZeIYgrySQ_4fWu-Aqr` |

3. 「Deployments」で `dev` ブランチの一番新しいものを開き、「Redeploy」を押す（設定は作り直したときに反映される）
4. そのページに出る URL が、テスト用サイトの URL

> この2つは、もともと公開しても大丈夫な値です（ブラウザに送られるもの）。

### 5. テスト用アカウントを許可する（必要なら）

大学アカウント以外でログインしたいときは、Supabase（テスト用）の「Table Editor」→ `test_emails` に、そのメールアドレスを1行足す。
