<div align="center">

<img src="app/apple-icon.png" width="88" alt="iTLフリマのアイコン。黒い四角に白い値札、値札には iTL の文字">

# iTLフリマ

**使わなくなった教科書を、次の学年へ。**

中央大学 国際情報学部（iTL）の学生どうしで、教科書や物をゆずり合うフリマ（学生による非公式サービス）。

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/) [![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/) [![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)<br>
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2F%20Auth%20%2F%20Storage-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/) [![Vercel](https://img.shields.io/badge/Vercel-公開-000000?logo=vercel&logoColor=white)](https://vercel.com/) [![Google](https://img.shields.io/badge/Google-ログイン-4285F4?logo=google&logoColor=white)](https://developers.google.com/identity) [![Gmail](https://img.shields.io/badge/Gmail-お知らせメール-EA4335?logo=gmail&logoColor=white)](https://support.google.com/mail/answer/7126229)

[アプリを開く](https://wauwaukyoukasho.vercel.app/) ・ [設計図](docs/DESIGN.md) ・ [技術の仕組み入門](docs/TECH_GUIDE.md)

</div>

| 項目 | 内容 |
|---|---|
| **URL** | https://wauwaukyoukasho.vercel.app/ ／ Vercel |
| **使える人** | 大学の Google アカウント（`@g.chuo-u.ac.jp`）を持っている人。ログインしなくても、出品の一覧は見られる |
| **テスト用のログイン** | `/login?test=1` から。許可したメールアドレス（`test_emails` の表）だけが入れる |
| **料金** | 完全無料。手数料もない。お金はアプリの中では扱わない |
| **公開の方法** | `main` に入ると Vercel が自動で組み立てて公開する。`dev` はテスト用の環境 |

<table>
  <tr>
    <td align="center" width="25%">
      <img src="docs/readme/home.png" width="190" alt="ホーム。検索欄、分野のタブ、教科書の出品が3列で並ぶ">
      <br><sub>ホーム</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/readme/listing.png" width="190" alt="出品のページ。教科書の表紙、授業名、値段、いいね、欲しい！のボタン">
      <br><sub>出品のページ</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/readme/trade.png" width="190" alt="やりとりのページ。受け渡しのボタン、支払いの方法、チャット">
      <br><sub>やりとり</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/readme/wanted.png" width="190" alt="探していますのページ。欲しい教科書を書く欄と、みんなの書き込み">
      <br><sub>探しています</sub>
    </td>
  </tr>
</table>

<sub>スクリーンショットは見本のデータ（実在の出品・人ではありません）。</sub>

## 目次

- [概要](#概要)
- [大事にしていること](#大事にしていること)
- [機能](#機能)
- [アーキテクチャ](#アーキテクチャ)
- [ログインとデータの守り方](#ログインとデータの守り方)
- [お知らせメール](#お知らせメール)
- [デプロイ環境](#デプロイ環境)
- [開発状況](#開発状況)
- [ローカル開発](#ローカル開発)
- [ディレクトリ構成](#ディレクトリ構成)
- [ドキュメント](#ドキュメント)
- [ライセンス](#ライセンス)

## 概要

教科書は高いのに、授業が終わると使わなくなる。先輩の家には去年の教科書が眠っていて、後輩は同じ本を新しく買っている。iTLフリマは、その教科書を学部の中で次の人に回すためのアプリ。

- 出品するときは、**授業名・先生名**も書く。探す人は「線形代数」「田中先生」のように、授業から探せる
- 欲しい人は「欲しい！」を押してリクエストを送る。出品者が承認すると、チャットで日時と場所を決める
- 受け渡しは**キャンパスで手渡し**。送料はかからず、その日のうちに受け取れる
- お金は受け渡しのときに、現金や PayPay で直接やりとりする。アプリは**お金にさわらない**
- 0円の出品もできる。卒業する先輩が後輩にゆずる使い方を考えている

対象は、中央大学 国際情報学部（市ヶ谷田町キャンパス）の学生。1学部・1キャンパスにしぼると、授業も受け渡しの場所も同じなので使いやすい。

## 大事にしていること

機能を足すときは、まずここに合っているかを確かめる（くわしくは [docs/DESIGN.md](docs/DESIGN.md)）。

| 決まり | どういうこと |
|---|---|
| 完全無料 | 使う人からお金をとらない。手数料もない。運営費も 0円（無料の枠の中で動かす） |
| お金を扱わない | 支払いは当人どうしで直接。アプリは「学生どうしのゆずり合いを手伝う」だけ |
| 非公式 | 中央大学の公認ではない。大学のロゴやマークは使わず、「非公式」と書く |
| 学内だけ | 大学のメールアドレスでログインした人だけが、出品ややりとりをできる |
| 文字はひかえめ | 説明を書きすぎない。ていねいで短い「です・ます」で書く |
| 読みやすい色 | 文字と背景の明るさの差は 4.5:1 以上。暗い表示にも対応する |

## 機能

| 機能 | 説明 |
|---|---|
| 探す | 授業名・教科書名・先生名で検索。分野のタブ（情報技術・法・政策・国際・社会など）、「販売中のみ」「無料のみ」、並び替え。見つからない時は「探しています」に書ける |
| 出品 | 写真は4枚まで（送る前に小さくする）。授業名・先生名・指定教科書か参考書か・状態・値段・支払いの方法。「探しています」から出品すると、題名が最初から入っている |
| いいね | 気になる出品を♡でとっておく。いいねの数も出る |
| コメント | 出品のページで、出品者に質問できる。返信もできる |
| 探しています | 欲しい教科書を書いておくと、持っている人がそこから出品できる。1人10件まで、60日で消える |
| やりとり | 「欲しい！」→ 出品者が承認 → チャットで日時と場所を決める → 受け渡し → 支払い → お礼。途中でやめることもできる |
| チャット | 写真を送れる。キャンパスの地図で場所を送れる。よく使うことば（定型文）を押すと入力欄に入る。新しいメッセージはすぐ届く（Realtime） |
| 支払いの案内 | PayPay の送り方を、はじめての人向けに案内する |
| お知らせ | ベルのマークに、リクエスト・承認・メッセージ・コメントなどが届く |
| お知らせメール | オンにした人には、大学のメールにもお知らせを送る（[くわしく](#お知らせメール)） |
| はじめての案内 | はじめてログインした人に、使い方を5枚で案内する。マイページからもう一度見られる |
| 日本語 / English | 表示の言語を切りかえられる |
| ご意見 | マイページから、運営にご意見を送れる |
| 退会 | マイページから。取引中のものがあると退会できない。退会すると、出品・写真・やりとりが消える |
| 暗い表示 | スマホの設定に合わせて、暗い表示になる |

## アーキテクチャ

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/architecture-dark.png">
  <img src="docs/readme/architecture.png" alt="システム構成図。ブラウザの画面（React）から Vercel の Next.js 16 へ、Next.js から Google ログインと Supabase（Auth・Postgres・Storage）へ。GitHub の main から Vercel で自動公開。Supabase の pg_cron が5分ごとに Edge Function を起こし、Gmail でお知らせメールを送る">
</picture>

<sub>システム構成図。<a href="docs/readme/architecture.png">ライト版</a> / <a href="docs/readme/architecture-dark.png">ダーク版</a>。アイコンは Lucide（ISC）と Simple Icons（CC0）。ロゴは各社の商標。図の作り方は <a href="docs/readme/src/gen.js">docs/readme/src/gen.js</a></sub>

| 領域 | 技術 |
|---|---|
| 画面 | Next.js 16（App Router）と React 19、TypeScript。見た目は Tailwind CSS 4。色は `app/globals.css` の1か所で決める |
| サーバーの処理 | Next.js の Server Actions（出品・コメント・取引など）。Vercel の上で動く |
| データ | Supabase の Postgres。だれが何を読める・書けるかは、データベースの決まり（RLS）で守る |
| ログイン | Supabase Auth と Google ログイン。大学のメールアドレス（`@g.chuo-u.ac.jp`）だけ通す |
| 写真 | Supabase Storage。出品の写真と、チャットの写真 |
| チャット | Supabase Realtime で、新しいメッセージをすぐ出す |
| お知らせメール | Supabase の pg_cron が5分ごとに Edge Function（`send-notifications`）を起こし、Gmail（SMTP）で送る |
| 起こしておく | Supabase の無料プランは、しばらく使わないと止まる。Vercel Cron が毎日1回 `/api/keepalive` を開いて起こしておく |

## ログインとデータの守り方

| 場面 | どうなるか |
|---|---|
| ログインしない | 出品の一覧と、出品のページは見られる。いいね・出品・やりとりはできない |
| ログインする | Google で、大学のアカウントを選ぶ。それ以外のアドレスは入れない |
| はじめてのログイン | ニックネームを決めて、はじめての案内を見る |
| 出品・やりとり | 自分の出品だけ直せる。チャットは、その取引の2人だけが読める（RLS で守る） |
| 退会 | 取引中のものがなければ、自分のデータを全部消す |

**秘密の情報は、コードに書かない。** Supabase の秘密のキー・データベースのパスワード・Google の Client Secret・Gmail のアプリパスワードは、Supabase や Vercel の管理画面にだけ入れる。画面のコードに入るのは、公開してよい URL と publishable key だけ。

## お知らせメール

| 決まり | どういうこと |
|---|---|
| 送る人 | 設定で「お知らせメール」をオンにした人だけ（マイページ →「お知らせメールの設定」） |
| 送るもの | リクエスト・承認・メッセージ・受け渡し・コメントなど。「〇〇さんから『題名』にリクエストが届きました」のように、何があったかが件名で分かる |
| 送りすぎない | 1つの取引・出品につき、開いて見るまで1通だけ。起きてから2分以上たったものを、5分ごとにまとめて送る |
| 自分のこと | 自分で自分の出品にコメントしても、お知らせは来ない |
| 届かない時 | 迷惑メールのフォルダに入ることがある。案内の画面にも書いてある |

## デプロイ環境

| 環境 | 説明 |
|---|---|
| 本番 | https://wauwaukyoukasho.vercel.app/ 。`main` に入ると Vercel が自動で公開する。データベースは本番用の Supabase |
| テスト用 | `dev` ブランチ。テスト用の Supabase（`itl-frima-dev`）を使う。メールは送らない（[docs/SETUP_DEV.md](docs/SETUP_DEV.md)） |
| ローカル | `npm run dev`（http://localhost:3000） |

- データベースの変更は `supabase/migrations/` に番号つきの SQL で残す（今は 0001〜0028）。**まずテスト用に入れて試し、大丈夫なら本番に入れる。**
- 本番のデータベースが変わる前の画面のコードは、`dev` にだけ入れる。本番に入れてから `main` に入れる。

## 開発状況

- **できていること**：Google ログイン（大学のアドレスだけ）、はじめての案内、出品（写真4枚）、検索と分野のタブ、いいね、コメントと返信、探しています、やりとり（リクエスト・承認・チャット・受け渡し・お礼・キャンセル）、チャットの写真と地図、PayPay の案内、お知らせ（ベル）、お知らせメール、日本語 / English、ご意見、退会、暗い表示、毎日の起こしておく処理
- **これから**：
  - データベースのバックアップ（GitHub Actions で週1回）
  - 利用規約の書き直しと、通報のボタン
  - 教科書以外の物も出品できるようにする
  - 「探しています」の続き：出品する時に「探している人がいます」と出す、探している物が出品されたらお知らせする
  - 退会した人のチャットの写真の片づけ

## ローカル開発

必要な環境：Node.js 20.9 以上、npm。Mac での準備は [docs/SETUP_MAC.md](docs/SETUP_MAC.md)。

| コマンド | 説明 |
|---|---|
| `npm install` | 部品を取ってくる（はじめの1回） |
| `npm run dev` | 手元で動かす（http://localhost:3000） |
| `npm run build` | 本番と同じように組み立てて、まちがいがないか確かめる |
| `npm run lint` | 書き方のまちがいを探す |
| `npx next typegen` | ページを足した時に、ページの型を作り直す |

- `.env.local.example` を `.env.local` にコピーして、Supabase の URL と publishable key を入れる（`NEXT_PUBLIC_SUPABASE_URL`・`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`）。秘密のキーは入れない。
- このリポジトリの Next.js は新しい版で、昔の書き方と違うところがある。書く前に `node_modules/next/dist/docs/` を読む（[AGENTS.md](AGENTS.md)）。

### 確かめ方

変えたら、スマホの大きさ（390×844）で、明るい表示と暗い表示の両方を見る。見た目の決まり：

- 文字と背景の明るさの差は 4.5:1 以上
- 文字はひかえめに。ていねいで短い「です・ます」
- 大学のロゴやマークは使わない

## ディレクトリ構成

<details>
<summary>ファイルツリーを表示</summary>

```text
wauwaukyoukasho
├── app/                              - 画面（1つのフォルダが1つのページ）
│   ├── page.tsx                      - ホーム（探す・出品の一覧）
│   ├── layout.tsx                    - すべてのページの外わく（ヘッダー・下のメニュー）
│   ├── globals.css                   - 色と文字の大きさ（ここ1か所で決める）
│   ├── icon.svg / apple-icon.png     - ブラウザのタブとホーム画面のアイコン
│   ├── listings/[id]/                - 出品のページ（コメント・いいね・欲しい！）と、編集
│   ├── sell/                         - 出品する
│   ├── wanted/                       - 探しています
│   ├── trades/                       - やりとりの一覧と、やりとりのページ（チャット）
│   ├── likes/                        - いいねした出品
│   ├── notifications/                - お知らせ
│   ├── mypage/                       - マイページ（プロフィール・メールの設定・ご意見・退会）
│   ├── welcome/                      - はじめての案内
│   ├── login/ auth/callback/         - ログイン
│   ├── guide/ terms/ goodbye/        - 使い方・利用規約・退会したあと
│   └── api/keepalive/                - 毎日1回、データベースを起こしておく
│
├── components/                       - いろいろなページで使う部品（カード・下のメニュー・地図など）
├── lib/                              - データのやりとり（出品・取引・コメント・お知らせ）と、ことば（i18n.tsx）
│   └── supabase/                     - Supabase につなぐ部品
│
├── supabase/
│   ├── migrations/                   - データベースの設計図（0001〜0028 の SQL）
│   ├── functions/send-notifications/ - お知らせメールを送る Edge Function
│   └── samples/                      - 見本の出品を入れる・消す SQL（テスト用）
│
├── docs/                             - 設計図と、準備の手順
│   └── readme/                       - README 用のスクリーンショットと構成図（src/ は図を作るスクリプト）
│
├── proxy.ts                          - ページを開く前に、ログインの情報を新しく保つ
├── vercel.json                       - Vercel Cron の設定（毎日の /api/keepalive）
├── AGENTS.md                         - この Next.js を書く時の注意
└── README.md
```

</details>

## ドキュメント

| ファイル | 内容 |
|---|---|
| [docs/DESIGN.md](docs/DESIGN.md) | 設計図。決まったこと、コンセプト、機能、画面、無料枠の見積もり |
| [docs/TECH_GUIDE.md](docs/TECH_GUIDE.md) | 技術の仕組み入門（Next.js・Supabase・Vercel がどうつながっているか） |
| [docs/SETUP_MAC.md](docs/SETUP_MAC.md) | Mac の開発環境の準備 |
| [docs/SETUP_DATABASE.md](docs/SETUP_DATABASE.md) | データベースの準備と、入れた migrations の一覧 |
| [docs/SETUP_GOOGLE_LOGIN.md](docs/SETUP_GOOGLE_LOGIN.md) | Google ログインの設定 |
| [docs/SETUP_DEV.md](docs/SETUP_DEV.md) | テスト用の環境（`dev` とテスト用の Supabase） |

## ライセンス

**このリポジトリは非公開のまま使う。** コードのライセンスはまだ決めていない。

- iTLフリマは学生による非公式のサービスで、中央大学とは関係ありません。
- アイコンはこのアプリのために作ったもので、大学のロゴやマークは使っていない。
- 構成図のアイコンは Lucide（ISC）と Simple Icons（CC0）。ロゴは各社の商標。
