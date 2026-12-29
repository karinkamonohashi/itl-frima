"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES, CONDITIONS, ITEM_CONDITIONS } from "@/lib/listings";
import { MAX_PHOTOS, PHOTO_BUCKET, isOwnPhotoPath } from "@/lib/photos";
import { getLang, getT } from "@/lib/i18n-server";
import { knownDbError, type Dict } from "@/lib/i18n";

export type SellState = { error?: string };

// 文字を取り出して前後の空白を消す。空なら null
function text(form: FormData, key: string, max: number) {
  const v = String(form.get(key) ?? "").trim();
  return v ? v.slice(0, max) : null;
}

// フォームの中身をチェックして、DB に入れる形にする（出品と編集で共通）。
// 画面側のチェックは飛ばされることがあるので、ここでも必ずチェックする（DB 側にも制約がある）。
function readForm(form: FormData, uid: string, t: Dict) {
  const e = t.sell;
  // 教科書か、ほかの物か。物のときは、授業名・先生名・シラバスの欄を空にする（授業名が空＝教科書ではない物）
  const isItem = form.get("kind") === "item";
  const course = isItem ? null : text(form, "course", 60);
  if (!isItem && !course) return { error: e.errCourse } as const;
  const title = text(form, "title", 100);
  if (!title) return { error: isItem ? e.errItemName : e.errTitle } as const;

  // 指定教科書／参考図書（任意。空なら null）
  const bookRole = isItem ? null : text(form, "book_role", 20);
  if (bookRole && !["required", "reference"].includes(bookRole)) return { error: e.errBookRole } as const;

  const condition = String(form.get("condition") ?? "");
  if (!((isItem ? ITEM_CONDITIONS : CONDITIONS) as readonly string[]).includes(condition)) return { error: e.errCondition } as const;

  const category = isItem ? "その他" : text(form, "category", 20);
  if (category && !(CATEGORIES as readonly string[]).includes(category)) return { error: e.errCategory } as const;

  // 値段の決め方：fixed（値段を決める）／free（無料）
  const mode = String(form.get("mode") ?? "fixed");
  if (!["fixed", "free"].includes(mode)) return { error: e.errMode } as const;
  const price = mode === "fixed" ? Number(String(form.get("price") ?? "").trim()) : 0;
  if (!Number.isInteger(price) || price < 0 || price > 100000) {
    return { error: e.errPrice } as const;
  }
  if (mode === "fixed" && price === 0) return { error: e.errFixedZero } as const;

  const payMethod = String(form.get("pay_method") ?? "paypay");
  if (!["any", "paypay", "cash"].includes(payMethod)) return { error: e.errPayMethod } as const;

  // 写真：画面で送っておいたファイルの場所のリスト（JSON）。自分のフォルダのものだけ受け付ける
  let photos: string[] = [];
  try {
    const raw: unknown = JSON.parse(String(form.get("photos") ?? "[]"));
    if (Array.isArray(raw)) photos = raw.filter((p): p is string => typeof p === "string");
  } catch {}
  if (photos.length > MAX_PHOTOS || photos.some((p) => !isOwnPhotoPath(p, uid))) {
    return { error: e.errPhotos } as const;
  }

  return {
    values: {
      title,
      course,
      book_role: bookRole,
      professor: isItem ? null : text(form, "professor", 40),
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
  const [supabase, t] = await Promise.all([createClient(), getT()]);
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return { error: t.sell.errLoginSell };

  const r = readForm(form, String(claims.claims.sub), t);
  if ("error" in r) return { error: r.error };

  const { data, error } = await supabase.from("listings").insert(r.values).select("id").single();
  if (error) {
    console.error("createListing failed", error);
    return { error: t.sell.errSave };
  }
  redirect(`/listings/${data.id}`);
}

// 出品を編集する。取引中・取引済みの本は、相手との約束が変わってしまうので編集できない
export async function updateListing(id: string, _prev: SellState, form: FormData): Promise<SellState> {
  const [supabase, t] = await Promise.all([createClient(), getT()]);
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return { error: t.sell.errLoginEdit };
  const uid = String(claims.claims.sub);

  const { data: before } = await supabase.from("listings").select("seller_id, status, photos").eq("id", id).maybeSingle();
  if (!before || before.seller_id !== uid) return { error: t.sell.errNotEditable };
  if (!["open", "hidden"].includes(before.status)) return { error: t.sell.editLocked };

  const r = readForm(form, uid, t);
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
    // リクエスト中に値段を変えた、など DB の決まり（0029）で止まったときは、その理由を出す
    return { error: knownDbError(error?.message, await getLang()) ?? t.sell.errSaveRetry };
  }

  // 外した写真は、置き場からも消す
  const removed = ((before.photos as string[] | null) ?? []).filter((p) => !r.values.photos.includes(p));
  if (removed.length) await supabase.storage.from(PHOTO_BUCKET).remove(removed);

  redirect(`/listings/${id}`);
}
