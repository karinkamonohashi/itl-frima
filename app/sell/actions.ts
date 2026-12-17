"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES, CONDITIONS } from "@/lib/listings";
import { MAX_PHOTOS, PHOTO_BUCKET, isOwnPhotoPath } from "@/lib/photos";

export type SellState = { error?: string };

// 文字を取り出して前後の空白を消す。空なら null
function text(form: FormData, key: string, max: number) {
  const v = String(form.get(key) ?? "").trim();
  return v ? v.slice(0, max) : null;
}

// フォームの中身をチェックして、DB に入れる形にする（出品と編集で共通）。
// 画面側のチェックは飛ばされることがあるので、ここでも必ずチェックする（DB 側にも制約がある）。
function readForm(form: FormData, uid: string) {
  const course = text(form, "course", 60);
  if (!course) return { error: "授業名を入力してください。" } as const;
  const title = text(form, "title", 100);
  if (!title) return { error: "教科書名を入力してください。" } as const;

  // 指定教科書／参考図書（任意。空なら null）
  const bookRole = text(form, "book_role", 20);
  if (bookRole && !["required", "reference"].includes(bookRole)) return { error: "指定／参考の選び方が正しくありません。" } as const;

  const condition = String(form.get("condition") ?? "");
  if (!(CONDITIONS as readonly string[]).includes(condition)) return { error: "状態を選んでください。" } as const;

  const category = text(form, "category", 20);
  if (category && !(CATEGORIES as readonly string[]).includes(category)) return { error: "分野の選び方が正しくありません。" } as const;

  // 値段の決め方：fixed（値段を決める）／free（無料）
  const mode = String(form.get("mode") ?? "fixed");
  if (!["fixed", "free"].includes(mode)) return { error: "価格の設定を選んでください。" } as const;
  const price = mode === "fixed" ? Number(String(form.get("price") ?? "").trim()) : 0;
  if (!Number.isInteger(price) || price < 0 || price > 100000) {
    return { error: "金額は 0〜100,000 円の整数で入力してください。" } as const;
  }
  if (mode === "fixed" && price === 0) return { error: "無料で譲るときは「無料」を選んでください。" } as const;

  const payMethod = String(form.get("pay_method") ?? "paypay");
  if (!["any", "paypay", "cash"].includes(payMethod)) return { error: "支払い方法の選び方が正しくありません。" } as const;

  // 写真：画面で送っておいたファイルの場所のリスト（JSON）。自分のフォルダのものだけ受け付ける
  let photos: string[] = [];
  try {
    const raw: unknown = JSON.parse(String(form.get("photos") ?? "[]"));
    if (Array.isArray(raw)) photos = raw.filter((p): p is string => typeof p === "string");
  } catch {}
  if (photos.length > MAX_PHOTOS || photos.some((p) => !isOwnPhotoPath(p, uid))) {
    return { error: "写真をもう一度選び直してください。" } as const;
  }

  return {
    values: {
      title,
      course,
      book_role: bookRole,
      professor: text(form, "professor", 40),
      category,
      condition,
      price,
      pay_method: payMethod,
      description: text(form, "description", 1000),
      photos,
    },
  } as const;
}

// 新しく出品する
export async function createListing(_prev: SellState, form: FormData): Promise<SellState> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return { error: "出品するにはログインしてください。" };

  const r = readForm(form, String(claims.claims.sub));
  if ("error" in r) return { error: r.error };

  const { data, error } = await supabase.from("listings").insert(r.values).select("id").single();
  if (error) {
    console.error("createListing failed", error);
    return { error: "保存できませんでした。時間をおいてもう一度お試しください。" };
  }
  redirect(`/listings/${data.id}`);
}

// 出品を編集する。取引中・取引済みの本は、相手との約束が変わってしまうので編集できない
export async function updateListing(id: string, _prev: SellState, form: FormData): Promise<SellState> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return { error: "編集するにはログインしてください。" };
  const uid = String(claims.claims.sub);

  const { data: before } = await supabase.from("listings").select("seller_id, status, photos").eq("id", id).maybeSingle();
  if (!before || before.seller_id !== uid) return { error: "この出品は編集できません。" };
  if (!["open", "hidden"].includes(before.status)) return { error: "取引中・取引済みの教科書は編集できません。" };

  const r = readForm(form, uid);
  if ("error" in r) return { error: r.error };

  // 出品中のままのときだけ書き換える（保存の直前にリクエストが承認された、などを防ぐ）
  const { data: saved, error } = await supabase
    .from("listings")
    .update(r.values)
    .eq("id", id)
    .in("status", ["open", "hidden"])
    .select("id");
  if (error || !saved?.length) {
    if (error) console.error("updateListing failed", error);
    return { error: "保存できませんでした。もう一度お試しください。" };
  }

  // 外した写真は、置き場からも消す
  const removed = ((before.photos as string[] | null) ?? []).filter((p) => !r.values.photos.includes(p));
  if (removed.length) await supabase.storage.from(PHOTO_BUCKET).remove(removed);

  redirect(`/listings/${id}`);
}
