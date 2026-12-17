import Link from "next/link";

// 使い方ガイド（仮）。ログインしていなくても読める
const STEPS = [
  { n: 1, title: "さがす", body: "ホームの検索欄に、授業名・教科書名・先生名を入力して探せます。分野や「販売中のみ」「無料のみ」で絞り込むこともできます。" },
  { n: 2, title: "いいね・欲しい！", body: "気になる教科書は ♡ でいいねしておけます。欲しいときは「欲しい！」を押すと、出品者にリクエストが届きます。" },
  { n: 3, title: "チャットで約束", body: "出品者が承認すると、チャットが使えるようになります。受け渡しの日時と場所を決めてください。入力欄の上の「📍 地図で場所を送る」から、1階の地図で場所を送れます（1階以外の場所はメッセージでお伝えください）。" },
  { n: 4, title: "支払いと受け渡し", body: "代金は、PayPay の「送る」で作成したリンクをチャットに貼り付けて支払えます（現金払いの教科書もあります）。教科書はキャンパスで受け渡しします。アプリ内でお金のやりとりは発生しません。" },
  { n: 5, title: "受け渡し済みを押す", body: "受け渡しが終わったら、お互いに受け渡し済みのボタンを押してください。取引が完了し、教科書は SOLD になります。" },
];

const FAQ = [
  ["料金はかかりますか？", "利用料・手数料は一切かかりません。"],
  ["誰が使えますか？", "中央大学の Google アカウント（@g.chuo-u.ac.jp）でログインした方のみご利用いただけます。国際情報学部（iTL）向けのサービスです。"],
  ["取引相手が来なかったら？", "まずはチャットで連絡してください。それでも難しい場合は「取引を中止する」から中止できます。"],
  ["公式のサービスですか？", "いいえ。学生が個人で運営している非公式サービスです。中央大学とは関係ありません。"],
];

export default function GuidePage() {
  return (
    <main className="mx-auto w-full pb-10 md:max-w-2xl">
      <p className="mt-4 inline-block rounded-full bg-accent-100 px-2 py-0.5 text-xs text-accent-900 dark:bg-accent-900/50 dark:text-accent-100">
        仮の内容です
      </p>
      <h1 className="mt-2 text-[17px] font-bold md:text-2xl">使い方</h1>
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

      <h2 className="mt-8 text-lg font-semibold md:text-xl">よくある質問</h2>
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
