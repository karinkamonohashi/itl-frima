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
  const label = `💴 ${t.pay.label(t.labels.payMethod[p.payMethod])}`;
  // 1行だけ。PayPay のやり方は「？」を押したときだけ開く
  return p.payMethod !== "cash" ? (
    <PayPayHint side={iAmBuyer ? "send" : "receive"} className="mt-2 text-sm">
      {label}
    </PayPayHint>
  ) : (
    <p className="mt-2 text-sm">
      {label}
      <span className="text-zinc-500">{t.pay.cash}</span>
    </p>
  );
}
