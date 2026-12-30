"use client";

// メニューなど、全ページで使う外わくがこわれた時だけ出る、最後の画面。
// 外わくの色や言語の設定は使えないので、見た目をここに直接書き、日本語と英語を両方出す
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="ja" style={{ colorScheme: "light dark" }}>
      <body style={{ margin: 0, padding: "64px 16px", textAlign: "center", fontFamily: "sans-serif", lineHeight: 1.6 }}>
        <title>エラー | iTLフリマ</title>
        <h1 style={{ fontSize: 20 }}>うまく表示できませんでした</h1>
        <p>少し待ってから、もう一度お試しください。</p>
        <p lang="en">Something went wrong. Please try again in a moment.</p>
        <button type="button" onClick={() => retry()} style={{ minHeight: 44, padding: "0 24px", fontSize: 15 }}>
          もう一度試す / Try again
        </button>
      </body>
    </html>
  );
}
