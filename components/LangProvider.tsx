"use client";

import { createContext, useContext, useEffect } from "react";
import { dict, type Lang } from "@/lib/i18n";

const LangContext = createContext<Lang>("ja");

// サーバーで決めた言語を、ブラウザ側の部品にも配る
export default function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  useEffect(() => {
    document.documentElement.lang = lang; // 読み上げソフトなどのため
  }, [lang]);
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);
export const useT = () => dict(useContext(LangContext));
