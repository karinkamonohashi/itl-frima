// 利用規約（案）。正式公開の前に、内容を見直すこと
const SECTIONS: [string, string[]][] = [
  ["このサービスについて", [
    "「わうわう教科書」（以下「本サービス」）は、中央大学の学生が個人で運営する非公式サービスです。中央大学とは関係ありません。",
    "本サービスは、学生同士が教科書を譲り合うための場所を提供するだけで、売買の当事者にはなりません。",
  ]],
  ["使える人", [
    "中央大学の Google アカウント（@g.chuo-u.ac.jp）を持つ人が使えます。",
    "アカウントを他の人に貸したり、他人になりすましたりしてはいけません。",
  ]],
  ["出品できるもの・できないもの", [
    "出品できるのは、授業で使う教科書・参考書など、自分が持っている本です。",
    "コピーした本、自分で作った問題集のコピー、試験問題など、著作権や大学のルールに反するものは出品できません。",
  ]],
  ["取引について", [
    "お金のやりとりは、当事者どうしで PayPay（送金リンク）や現金で行います。本サービスはお金を預かりません。",
    "トラブルは当事者どうしで解決してください。運営者は責任を負いません。",
    "本の受け渡しは、人の多い場所・明るい時間にしましょう。",
  ]],
  ["禁止していること", [
    "嘘の出品、悪口・嫌がらせ、学業と関係ない勧誘、個人情報を聞き出すこと。",
    "これらがあった場合、運営者は出品やアカウントを止めることがあります。",
  ]],
  ["個人情報", [
    "保存するのは、メールアドレス・ニックネーム・出品・取引・チャットの内容です。",
    "これらは本サービスを動かすためだけに使い、他の目的には使いません。",
  ]],
  ["変更・終了", ["本サービスは予告なく内容を変えたり、終了したりすることがあります。"]],
];

export default function TermsPage() {
  return (
    <main className="mx-auto w-full pb-10 md:max-w-2xl">
      <p className="mt-4 rounded-lg bg-accent-100 px-3 py-2 text-xs text-accent-900 dark:bg-accent-900/50 dark:text-accent-100">
        これは<strong>案（たたき台）</strong>です。正式に公開する前に見直します。
      </p>
      <h1 className="mt-4 text-[17px] font-bold md:text-2xl">利用規約（案）</h1>
      {SECTIONS.map(([title, items], i) => (
        <section key={title} className="mt-6">
          <h2 className="text-base font-bold">
            第{i + 1}条　{title}
          </h2>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
            {items.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
        </section>
      ))}
    </main>
  );
}
