# 開発環境の準備（Mac）

段階0の前半です。上から順に進めてください。各手順の最後に、うまくいったか確かめるコマンドを書いてあります。

> **ターミナル**とは、文字でMacに命令するアプリです。`⌘ + スペース` で「ターミナル」と入力すると開けます。
> 下のコマンドは**1行ずつ**コピーして貼り付け、Enter で実行します。

## 1. Git（ファイルの変更履歴を残す道具）
```bash
xcode-select --install
```
ウィンドウが出たら「インストール」を押します（10分くらいかかります）。「already installed」と表示されたら、もう入っているので次へ進みます。

確認：
```bash
git --version
```
`git version 2.xx` のように表示されればOKです。

## 2. Node.js（JavaScriptをMac上で動かすもの。Next.js に必要）
1. https://nodejs.org を開き、**LTS**（長期サポート版）と書かれた方の macOS インストーラをダウンロードします
2. ダウンロードしたファイルを開いて、指示どおりに進めます

確認（ターミナルを一度閉じて開き直してから）：
```bash
node -v
```
```bash
npm -v
```
それぞれバージョン番号が表示されればOKです。

## 3. VS Code（コードを書くアプリ）
1. https://code.visualstudio.com からダウンロードして、「アプリケーション」フォルダに入れます
2. VS Code を開き、`⌘ + Shift + P` を押して「shell command」と入力し、**Install 'code' command in PATH** を選びます（ターミナルから `code .` で開けるようになります）
3. 左の拡張機能アイコン（四角が4つ）から、次の拡張機能を入れておくと便利です
   - **ESLint**（コードのミスを指摘してくれる）
   - **Prettier**（コードの見た目を自動で整える）
   - **Tailwind CSS IntelliSense**（CSSの候補を出してくれる）
   - **Japanese Language Pack**（メニューを日本語にする。任意）

## 4. このリポジトリを手元に持ってくる
```bash
mkdir -p ~/dev
```
```bash
cd ~/dev
```
```bash
git clone https://github.com/karinkamonohashi/wauwaukyoukasho.git
```
```bash
cd wauwaukyoukasho
```
```bash
git checkout claude/beautiful-darwin-luwv20
```
```bash
code .
```
VS Code が開いて、左側に `docs` フォルダが見えればOKです。

> clone のときにパスワードを聞かれた場合は、GitHub Desktop（https://desktop.github.com）を入れてログインし、そこから clone するのが一番簡単です。

## 5. 使うサービスのアカウントを作る（どれも無料・カード登録なし）
| サービス | 用途 | 登録のしかた |
|---|---|---|
| **GitHub** | コードを保存する場所 | 登録済み |
| **Supabase** (https://supabase.com) | DB・ログイン・写真の保存 | 「Continue with GitHub」で登録 → **New project** → Region は **Northeast Asia (Tokyo)** を選ぶ。DBのパスワードはパスワード管理アプリなどに保存しておく |
| **Vercel** (https://vercel.com) | サイトを公開する場所 | 「Continue with GitHub」で登録 → プランは **Hobby** |
| **Google Cloud** (https://console.cloud.google.com) | Googleログイン用の設定 | **個人の Gmail で**ログインする（大学アカウントだと制限されることがある）。設定は段階0の後半で一緒にやります |

## 終わったら
次のコマンドの結果を教えてください。全部そろっていれば、Next.js の雛形を作ってページの公開まで進みます。
```bash
git --version && node -v && npm -v
```
