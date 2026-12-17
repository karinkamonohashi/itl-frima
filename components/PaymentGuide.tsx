import PayPayHint from "./PayPayHint";
import { PAY_METHOD_LABELS, type PayMethod } from "@/lib/listings";

type Props = { price: number; payMethod: PayMethod };

const isFree = ({ price }: Props) => price === 0;

// 商品ページ用：払い方（1行だけ）
export function PaymentSummary(p: Props) {
  // 無料なら値段のところに「無料」と大きく出ているので、ここは出さない
  if (isFree(p)) return null;
  return (
    <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
      支払い：{PAY_METHOD_LABELS[p.payMethod]}
    </p>
  );
}

// 取引画面用：払い方（PayPay はリンクで送る。会わなくても送れる）
export function PaymentSteps({ iAmBuyer, ...p }: Props & { iAmBuyer: boolean }) {
  if (isFree(p)) return null;
  const paypay = p.payMethod !== "cash";
  return (
    <div className="mt-4 rounded-xl bg-surface p-4 text-sm ring-1 ring-zinc-200 dark:ring-zinc-800">
      <p className="font-bold">支払い：{PAY_METHOD_LABELS[p.payMethod]}</p>
      {paypay ? (
        <PayPayHint side={iAmBuyer ? "send" : "receive"} className="mt-1 text-zinc-600 dark:text-zinc-400">
          {iAmBuyer ? "PayPay の「送る」でリンクを作成し、下のチャットに貼り付けてください。" : "チャットに届いた PayPay のリンクから受け取れます。"}
        </PayPayHint>
      ) : (
        <p className="mt-1 leading-relaxed text-zinc-600 dark:text-zinc-400">受け渡しのときに現金でお支払いください。</p>
      )}
    </div>
  );
}
