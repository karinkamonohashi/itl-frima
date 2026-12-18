// サーバー側で「今の言語」を決める。
// 1. 自分で選んだ言語（cookie）があればそれ
// 2. なければブラウザ（スマホ）の言語設定：いちばん好きな言語が日本語なら日本語、それ以外なら英語
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { LANG_COOKIE, dict, type Lang } from "@/lib/i18n";

export const getLang = cache(async (): Promise<Lang> => {
  const saved = (await cookies()).get(LANG_COOKIE)?.value;
  if (saved === "ja" || saved === "en") return saved;
  const accept = (await headers()).get("accept-language")?.trim().toLowerCase() ?? "";
  if (!accept || accept.startsWith("ja")) return "ja";
  return "en";
});

export async function getT() {
  return dict(await getLang());
}
