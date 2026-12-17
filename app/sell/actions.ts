"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES, CONDITIONS } from "@/lib/listings";
import { MAX_PHOTOS, isOwnPhotoPath } from "@/lib/photos";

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

  const course = text(form, "course", 60);
  if (!course) return { error: "授業名を入力してください。" };
  const title = text(form, "title", 100);
  if (!title) return { error: "教科書名を入力してください。" };

  // 指定教科書／参考図書（任意。空なら null）
  const bookRole = text(form, "book_role", 20);
  if (bookRole && !["required", "reference"].includes(bookRole)) return { error: "指定／参考の選び方が正しくありません。" };

  const condition = String(form.get("condition") ?? "");
  if (!(CONDITIONS as readonly string[]).includes(condition)) return { error: "状態を選んでください。" };

  const category = text(form, "category", 20);
  if (category && !(CATEGORIES as readonly string[]).includes(category)) return { error: "分野の選び方が正しくありません。" };

  // 値段の決め方：fixed（値段を決める）／free（無料）
  const mode = String(form.get("mode") ?? "fixed");
  if (!["fixed", "free"].includes(mode)) return { error: "値段の決め方を選んでください。" };
  const rawPrice = String(form.get("price") ?? "").trim();
  // 無料は 0。値段を決めるときだけ入力を使う
  const price = mode === "fixed" ? Number(rawPrice) : 0;
  if (!Number.isInteger(price) || price < 0 || price > 100000) {
    return { error: "金額は 0〜100,000 円の整数で入力してください。" };
  }
  if (mode === "fixed" && price === 0) return { error: "無料で譲るときは「無料」を選んでください。" };

  const payMethod = String(form.get("pay_method") ?? "paypay");
  if (!["any", "paypay", "cash"].includes(payMethod)) return { error: "受け取り方の選び方が正しくありません。" };

  // 写真：画面で送っておいたファイルの場所のリスト（JSON）。自分のフォルダのものだけ受け付ける
  let photos: string[] = [];
  try {
    const raw: unknown = JSON.parse(String(form.get("photos") ?? "[]"));
    if (Array.isArray(raw)) photos = raw.filter((p): p is string => typeof p === "string");
  } catch {}
  const uid = String(claims.claims.sub);
  if (photos.length > MAX_PHOTOS || photos.some((p) => !isOwnPhotoPath(p, uid))) {
    return { error: "写真をもう一度選び直してください。" };
  }

  const meetPlace = text(form, "meet_place", 40);
  if (!meetPlace) return { error: "受け渡し場所を選んでください。" };

  const { data, error } = await supabase
    .from("listings")
    .insert({
      title,
      course,
      book_role: bookRole,
      photos,
      professor: text(form, "professor", 40),
      category,
      condition,
      price,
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
