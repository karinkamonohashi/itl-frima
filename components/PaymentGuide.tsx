import { PAY_METHOD_LABELS, thanksHint, type PayMethod, type PriceType } from "@/lib/listings";

type Props = { price: number; priceType: PriceType; payMethod: PayMethod };

const isFree = ({ price, priceType }: Props) => priceType === "fixed" && price === 0;
const usesPayPay = (m: PayMethod) => m !== "cash";

// 商品ページ用：払い方のまとめ（小さめ）
export function PaymentSummary(p: Props) {
  if (isFree(p)) {
    return <Box title="お金のやりとりなし">無料で譲ります。受け渡しのときにお金は要りません。</Box>;
  }
  const hint = thanksHint(p.price, p.priceType);
  return (
    <Box title={`支払い：${PAY_METHOD_LABELS[p.payMethod]}（会ったときにその場で）`}>
      {p.priceType === "thanks" ? (
        <>
          <strong>金額は自由です。</strong>
          {hint ? `${hint}を参考に、` : ""}お礼の気持ちで払ってください。
        </>
      ) : (
        <>本を見て確かめてから、その場で払えます。前払いは要りません。</>
      )}
    </Box>
  );
}

// 取引画面用：当日の流れ
export function PaymentSteps({ iAmBuyer, ...p }: Props & { iAmBuyer: boolean }) {
  const hint = thanksHint(p.price, p.priceType);
  const free = isFree(p);
  const steps: string[] = ["会ったら、まず本の状態をいっしょに確かめる"];

  if (!free) {
    if (p.priceType === "thanks") {
      steps.push(
        iAmBuyer
          ? `払う金額はあなたが決めます${hint ? `（${hint}）` : ""}。お礼の気持ちでOK`
          : `金額は相手が決めます${hint ? `（${hint}）` : ""}。受け取ったらお礼を伝えよう`,
      );
    }
    if (usesPayPay(p.payMethod)) {
      steps.push(
        iAmBuyer
          ? "その場で PayPay：相手が見せる「受け取る」の QR コードを読み取って送る" +
              (p.payMethod === "any" ? "（現金でもOK）" : "")
          : "その場で PayPay：アプリの「受け取る」で自分の QR コードを見せる" + (p.payMethod === "any" ? "（現金でもOK）" : ""),
      );
      steps.push(iAmBuyer ? "相手の画面で、届いたことを確かめてもらう" : "PayPay の履歴で、届いたことを確かめる");
    } else {
      steps.push("その場で現金で払う（おつりが出ないように用意しておくと楽）");
    }
  }
  steps.push("おたがいに、この画面の「受け渡し済み」を押す");

  return (
    <div className="mt-4 rounded-xl bg-surface p-4 ring-1 ring-zinc-200 dark:ring-zinc-800">
      <p className="text-sm font-bold">当日の流れ{free ? "" : `（支払い：${PAY_METHOD_LABELS[p.payMethod]}）`}</p>
      <ol className="mt-2 space-y-1.5 text-sm">
        {steps.map((s, i) => (
          <li key={s} className="flex gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-700 text-[11px] font-bold text-white dark:bg-brand-400 dark:text-brand-950">
              {i + 1}
            </span>
            <span className="leading-snug">{s}</span>
          </li>
        ))}
      </ol>
      {!free && (
        <p className="mt-3 rounded-lg bg-accent-100 px-3 py-2 text-xs leading-relaxed text-accent-900 dark:bg-accent-900/40 dark:text-accent-100">
          ⚠️ お金はアプリを通りません。<strong>本を受け取る前に送る「前払い」はおすすめしません</strong>
          （相手が来られなかったとき、返ってこないことがあります）。
        </p>
      )}
    </div>
  );
}

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-4 rounded-xl bg-surface p-3 text-sm ring-1 ring-zinc-200 dark:ring-zinc-800">
      <p className="font-bold">{title}</p>
      <p className="mt-1 leading-relaxed text-zinc-600 dark:text-zinc-400">{children}</p>
    </div>
  );
}
