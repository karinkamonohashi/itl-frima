"use server";

import { cookies } from "next/headers";
import { LANG_COOKIE, type Lang } from "@/lib/i18n";

// 言語を切り替える。1年間おぼえておく
export async function setLang(lang: Lang) {
  if (lang !== "ja" && lang !== "en") return;
  (await cookies()).set(LANG_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
}
