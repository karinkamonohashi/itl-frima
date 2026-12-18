"use client";

import PayPayHint from "./PayPayHint";
import { useT } from "./LangProvider";
import type { PayMethod } from "@/lib/listings";

type Props = { price: number; payMethod: PayMethod };

const isFree = ({ price }: Props) => price === 0;

// 取引画面用：払い方（PayPay はリンクで送る。会わなくても送れる）
export function PaymentSteps({ iAmBuyer, ...p }: Props & { iAmBuyer: boolean }) {
  const t = useT();
  if (isFree(p)) return null;
  const paypay = p.payMethod !== "cash";
  return (
    <div className="mt-4 rounded-xl bg-surface p-4 text-sm ring-1 ring-zinc-200 dark:ring-zinc-800">
      <p className="font-bold">{t.pay.label(t.labels.payMethod[p.payMethod])}</p>
      {paypay ? (
        <PayPayHint side={iAmBuyer ? "send" : "receive"} className="mt-1 text-zinc-600 dark:text-zinc-400">
          {iAmBuyer ? t.pay.buyerHint : t.pay.sellerHint}
        </PayPayHint>
      ) : (
        <p className="mt-1 leading-relaxed text-zinc-600 dark:text-zinc-400">{t.pay.cash}</p>
      )}
    </div>
  );
}
