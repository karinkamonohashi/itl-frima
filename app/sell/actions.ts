"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES, CONDITIONS } from "@/lib/listings";

export type SellState = { error?: string };

// 文字を取り出して前後の空白を消す。空なら null
function text(form: FormData, key: string, max: number) {
  const v = String(form.get(key) ?? "").trim();
  return v ? v.slice(0, max) : null;
}

// 出品フォームから呼ばれる。入力をチェックして DB に保存する。
// 画面側のチェックは飛ばされることがあるので、ここでも必ずチェックする（DB 側にも制約がある）。
export async function createListing(_prev: SellState, form: FormData): Promise<SellState> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return { error: "出品するにはログインしてください。" };

  const title = text(form, "title", 100);
  if (!title) return { error: "書名を入力してください。" };

  const condition = String(form.get("condition") ?? "");
  if (!(CONDITIONS as readonly string[]).includes(condition)) return { error: "状態を選んでください。" };

  const category = text(form, "category", 20);
  if (category && !(CATEGORIES as readonly string[]).includes(category)) return { error: "分野の選び方が正しくありません。" };

  // 値段の決め方：fixed（値段を決める）／thanks（お気持ち）／free（無料）
  const mode = String(form.get("mode") ?? "fixed");
  if (!["fixed", "thanks", "free"].includes(mode)) return { error: "値段の決め方を選んでください。" };
  const rawPrice = String(form.get("price") ?? "").trim();
  // お気持ちの目安は空でもよい（0 = 目安なし）。無料は 0
  const price = mode === "free" || (mode === "thanks" && rawPrice === "") ? 0 : Number(rawPrice);
  if (!Number.isInteger(price) || price < 0 || price > 100000) {
    return { error: "金額は 0〜100,000 円の整数で入力してください。" };
  }
  if (mode === "fixed" && price === 0) return { error: "無料で譲るときは「無料」を選んでください。" };

  const payMethod = String(form.get("pay_method") ?? "any");
  if (!["any", "paypay", "cash"].includes(payMethod)) return { error: "受け取り方の選び方が正しくありません。" };

  const isbnRaw = text(form, "isbn", 20)?.replace(/[\s-]/g, "") ?? null;
  if (isbnRaw && !/^[0-9X]{10,13}$/.test(isbnRaw)) return { error: "ISBN は10桁か13桁の数字で入力してください。" };

  const meetPlace = text(form, "meet_place", 40);
  if (!meetPlace) return { error: "受け渡し場所を選んでください。" };

  const { data, error } = await supabase
    .from("listings")
    .insert({
      title,
      author: text(form, "author", 100),
      isbn: isbnRaw,
      course: text(form, "course", 60),
      professor: text(form, "professor", 40),
      category,
      condition,
      price,
      price_type: mode === "thanks" ? "thanks" : "fixed",
      pay_method: payMethod,
      meet_place: meetPlace,
      description: text(form, "description", 1000),
    })
    .select("id")
    .single();

  if (error) {
    console.error("createListing failed", error);
    return { error: "保存できませんでした。時間をおいてもう一度お試しください。" };
  }

  redirect(`/listings/${data.id}`);
}
