# Googleログインの設定（大学アカウントで使えるかのテスト）

ログイン用のコードはもう入っています。あとは3つのサービスを**つなぐ設定**をするだけです。

```
[iTLフリマ] ──「Googleでログインしたい」──▶ [Supabase] ──▶ [Google]
       ▲                                                          │
       └──────── 「この人は ○○@g.chuo-u.ac.jp です」 ◀─────────────┘
```
- **Supabase**：ログインの窓口。アプリは Supabase とだけ話す
- **Google Cloud**：「iTLフリマというアプリが Google ログインを使います」と Google に登録する場所
- この3者が互いを知っている必要があるので、**URL と鍵を交換する**のが今回の作業です

> 途中で出てくる **Client Secret** は、他人に見せてはいけない値です。チャットや GitHub に貼らないでください。

---

## A. Supabase：接続情報を確認する
1. https://supabase.com/dashboard でプロジェクトを開く（まだなら **New project**、Region は **Tokyo**）
2. 上部の **Connect** ボタン（または左下の Project Settings → **API Keys**）を開き、次の2つをメモする
   - **Project URL**：`https://xxxxxxxx.supabase.co`
   - **Publishable key**：`sb_publishable_...` で始まるもの（古い画面では `anon` `public` と書かれたもの）
   - ⚠️ `secret` や `service_role` と書かれた鍵は**使わない**
3. 左メニュー **Authentication → Sign In / Providers → Google** を開き、**Callback URL** をコピーしておく
   - `https://xxxxxxxx.supabase.co/auth/v1/callback` のような形

## B. Google Cloud：ログイン用の設定を作る（**個人の Gmail で**）
1. https://console.cloud.google.com を開き、上部のプロジェクト選択 → **新しいプロジェクト** → 名前 `wauwaukyoukasho` で作成
2. 検索欄に「**Google Auth Platform**」と入力して開き、**開始**（Get started）を押す
   - アプリ名：`iTLフリマ`（以前は `わうわう教科書`。名前を変えたら、ここも同じに直す）
   - ユーザーサポートメール：自分の Gmail
   - 対象（Audience）：**外部**（External）
   - 連絡先メール：自分の Gmail
3. 左メニュー **対象（Audience）** → **テストユーザー** → **ADD USERS** で、**自分の `@g.chuo-u.ac.jp` のアドレス**を追加
   - 公開ステータスが「テスト中」の間は、ここに追加した人だけがログインできる。友達に試してもらうときは、その人も追加する
4. 左メニュー **クライアント（Clients）** → **クライアントを作成**
   - アプリケーションの種類：**ウェブ アプリケーション**
   - 名前：`wauwaukyoukasho-web`
   - **承認済みの JavaScript 生成元**：
     - `http://localhost:3000`
     - `https://（あなたの Vercel の URL）`  ← 例：`https://wauwaukyoukasho.vercel.app`（最後に `/` を付けない）
   - **承認済みのリダイレクト URI**：A-3 でコピーした Supabase の **Callback URL**
   - **作成** → 表示される **クライアント ID** と **クライアント シークレット** をメモ

## C. Supabase：Google とつなぐ
1. **Authentication → Sign In / Providers → Google** を開いて **Enable** をオン
2. B-4 の **Client ID** と **Client Secret** を貼り付けて **Save**
3. **Authentication → URL Configuration** を開く
   - **Site URL**：`https://（あなたの Vercel の URL）`
   - **Redirect URLs** に次の2つを追加（Add URL）
     - `http://localhost:3000/**`
     - `https://（あなたの Vercel の URL）/**`

## D. アプリに接続情報を入れる
### 手元（Mac）
```bash
cd ~/dev/wauwaukyoukasho
```
```bash
git pull
```
```bash
npm install
```
```bash
cp .env.local.example .env.local
```
```bash
code .env.local
```
開いたファイルの2行を、A-2 でメモした値に書き換えて保存する。`.env.local` は GitHub には上がらない設定になっている。

### Vercel
1. Vercel のプロジェクト → **Settings → Environment Variables**
2. 次の2つを追加（Environments は全部チェックのままでOK）
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = Publishable key
3. **Deployments** タブ → 一番上の右の「…」→ **Redeploy**
   - 環境変数はビルドのときに読み込まれるので、**追加したあとに Redeploy しないと反映されない**

## E. テストする
1. 手元で `npm run dev` → http://localhost:3000 → **ログイン** → **大学アカウントでログイン**
2. 大学アカウントを選ぶ

| 結果 | 意味 | 次にやること |
|---|---|---|
| トップに「**ログイン中：○○@g.chuo-u.ac.jp**」 | 🎉 成功。Googleログインで進められる | Vercel の URL でも同じように試す。スマホでも試す |
| Google の画面で「**アクセスをブロック：管理者が…**」「**admin_policy_enforced**」 | 大学が外部アプリへのログインを制限している | メールにコードを送る方式に切り替える（教えてください） |
| 「**アクセスをブロック：…テストユーザー…**」 | B-3 のテストユーザーに入っていない | B-3 をやり直す |
| 「**redirect_uri_mismatch**」 | B-4 のリダイレクト URI が Supabase の Callback URL と一致していない | 1文字ずつ見比べる |
| 「**@g.chuo-u.ac.jp のアカウントでログインしてください**」 | 個人の Gmail などでログインした（正しく拒否されている） | 大学アカウントを選び直す |

3. ついでに、**個人の Gmail でログインすると拒否されること**も確かめておく（大学アカウント以外を弾けているかのテスト）
