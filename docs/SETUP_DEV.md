# デモ版とテスト用のデータベース

本番を汚さずにためせるサイトです。中身は全部見本で、アカウントなしでさわれます。

| | 本番 | デモ版 |
|---|---|---|
| サイト | https://wauwaukyoukasho.vercel.app | https://itl-frima-demo.vercel.app |
| Vercel のプロジェクト | `wauwaukyoukasho` | `itl-frima-demo` |
| Supabase | `wauwaukyoukasho`（`jfhrqwhnmrextgzmdaqq`） | `itl-frima-dev`（`rnqtyskgczdqnnpuchqr`） |
| ブランチ | `main` | `main`（同じ） |
| 入り方 | 大学アカウント | ボタン1つ（匿名ログイン） |
| メール通知 | 送る | 送らない |

コードは同じです。**違いは、Vercel の環境変数だけ**です。

| Key | デモ版の Value |
|---|---|
| `NEXT_PUBLIC_DEMO` | `1`（本番には**入れない**） |
| `NEXT_PUBLIC_SUPABASE_URL` | テスト用の Supabase の URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | テスト用の Supabase の publishable key |

環境変数を変えたら、Vercel で Redeploy するまで画面は変わりません。

## 設定（最初に1回）

順番どおりに行います。SQL を先に入れないと、だれもデモに入れません。

1. **見本のデータを入れる**：Supabase で `itl-frima-dev` を開く →「SQL Editor」で、次の順に実行する
   1. [`supabase/demo/bot.sql`](../supabase/demo/bot.sql)：見本の人が、自動で返事をする
   2. [`supabase/demo/seed.sql`](../supabase/demo/seed.sql)：見本の出品
   3. [`supabase/demo/guest.sql`](../supabase/demo/guest.sql)：ゲストごとに、さわれる状態を作る
2. **匿名ログインをオンにする**：同じ `itl-frima-dev` の「Authentication」→「Sign In / Providers」→「Allow anonymous sign-ins」をオン →「Save changes」
3. **`main` を見るようにする**：Vercel の `itl-frima-demo` →「Settings」→「Environments」→「Production」→「Branch Tracking」を `main` にして「Save」→ 次に `main` が変わると公開される（すぐ出したいときは「Deployments」から Redeploy）

> 本番の Supabase では、匿名ログインをオンにしません。`supabase/demo/` の SQL も実行しません（まちがえて実行しても、最初の確認で止まります）。

## しくみ

- ゲストには、見本を**その人専用にコピー**して見せます。ゲストどうしの物は、おたがいに見えません。
- 写真のファイルは置けません。出品には [`public/demo/`](../public/demo) の見本の写真を選びます。
- 登録から3日たったゲストは、データごと自動で消えます（毎時17分）。
- ゲストを増やせるのは、全体で1時間に200人、同時に500人までです。Supabase 側にも、1つの IP から1時間に30回までの制限があります。

## 困ったとき

| こんなとき | すること |
|---|---|
| 「今は開けませんでした」と出る | 匿名ログインがオンか、SQL が3つとも入っているかを見る。混み合っているときは、少し待つ |
| サイトが動かない | 無料プランは、使わない日が続くと止まる。Supabase の画面で元に戻す |
| 見本を作り直したい | [`reset.sql`](../supabase/demo/reset.sql) → `seed.sql` の順に実行する（ゲストも消える） |
| 自動の片づけが動いていない | SQL Editor で `select public.demo_cleanup();` を実行する |

## データベースの変更を試す

新しい `supabase/migrations/` は、先にテスト用で試してから本番に入れます。`handle_new_user` か `is_university_email` を作り直す変更を入れたら、`guest.sql` をもう一度実行します（ゲストが入れなくなるため）。メールを送る仕組み（`claim_notifications` など）は、テスト用には入れません。
