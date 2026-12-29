// 出品写真の置き場所（Supabase Storage）。ブラウザでもサーバーでも使える
import { isDemoPhoto } from "@/lib/demo";
import { SUPABASE_URL } from "@/lib/supabase/config";

export const PHOTO_BUCKET = "listing-photos";
export const MAX_PHOTOS = 4;

// 保存したパス（"ユーザーID/ランダム.jpg"）から、表示用の URL を作る
export function photoUrl(path: string) {
  if (isDemoPhoto(path)) return `/${path}`; // デモ版の見本の写真（public/demo/）
  return `${SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/${path}`;
}

// 自分のフォルダの、アプリが作った名前のファイルだけ OK（DB の listing_photos_ok と同じルール）
export function isOwnPhotoPath(path: string, userId: string) {
  if (isDemoPhoto(path)) return true;
  return new RegExp(`^${userId}/[0-9a-f-]{36}\\.(jpg|webp)$`).test(path);
}
export const CHAT_PHOTO_BUCKET = "chat-photos"; // 非公開。取引の2人だけ見られる（0017）
