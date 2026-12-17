import Link from "next/link";

// 使い方ガイド（仮）。ログインしていなくても読める
const STEPS = [
  { n: 1, title: "さがす", body: "ホームで授業名・教科書名・先生名を入れて検索。分野や「販売中のみ」「無料のみ」でしぼりこめます。" },
  { n: 2, title: "いいね・欲しい！", body: "気になる本は♡で保存。買いたいときは「欲しい！」を押すと、出品者にリクエストが届きます。" },
  { n: 3, title: "チャットで約束", body: "出品者が承認するとチャットが開きます。受け渡しの日時と場所を決めましょう。チャットの「📍 1階の地図で待ち合わせ場所を送る」から、地図で場所を送れます（1階以外は文で）。" },
  { n: 4, title: "支払いと受け渡し", body: "お金は PayPay の「送る」で作ったリンクをチャットに貼って送れます（現金の本もあります）。本はキャンパスで受け取ります。アプリの中でお金は動きません。" },
  { n: 5, title: "受け渡し済みを押す", body: "おたがいに「受け渡し済み」を押すと取引完了。本は SOLD になります。" },
];

const FAQ = [
  ["お金はかかりますか？", "アプリは完全無料です。手数料もありません。"],
  ["だれが使えますか？", "中央大学の Google アカウント（@g.chuo-u.ac.jp）でログインした人だけです。国際情報学部（iTL）向けに作っています。"],
  ["相手が来なかったら？", "チャットで連絡してみてください。どうしても無理なら「取引をやめる」で中止できます。"],
  ["公式のサービスですか？", "いいえ。学生が個人で作っている非公式サービスで、大学とは関係ありません。"],
];

export default function GuidePage() {
  return (
    <main className="mx-auto w-full pb-10 md:max-w-2xl">
      <p className="mt-4 inline-block rounded-full bg-accent-100 px-2 py-0.5 text-[11px] text-accent-900 dark:bg-accent-900/50 dark:text-accent-100">
        仮の内容です
      </p>
      <h1 className="mt-2 text-xl font-bold">使い方</h1>
      <ol className="mt-4 space-y-3">
        {STEPS.map((s) => (
          <li key={s.n} className="flex gap-3 rounded-xl bg-surface p-4 ring-1 ring-zinc-200 dark:ring-zinc-800">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-700 text-sm font-bold text-white dark:bg-brand-400 dark:text-brand-950">
              {s.n}
            </span>
            <div>
              <p className="font-bold">{s.title}</p>
              <p className="mt-0.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <h2 className="mt-8 text-base font-bold">よくある質問</h2>
      <dl className="mt-2 divide-y divide-zinc-200 dark:divide-zinc-800">
        {FAQ.map(([q, a]) => (
          <div key={q} className="py-3">
            <dt className="text-sm font-bold">Q. {q}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{a}</dd>
          </div>
        ))}
      </dl>

      <Link href="/terms" className="mt-6 inline-block text-sm text-brand-700 underline dark:text-brand-400">
        利用規約（案）を読む
      </Link>
    </main>
  );
}
