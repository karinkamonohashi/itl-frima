"use client";

import { unstable_isUnrecognizedActionError, unstable_rethrow } from "next/navigation";
import { useT } from "@/components/LangProvider";
import type { Dict } from "@/lib/i18n";

function reason(e: unknown, t: Dict) {
  // 開いたままの間にアプリが新しくなって、古い画面からは送れなくなった
  if (unstable_isUnrecognizedActionError(e)) return t.errors.updated;
  // 通信そのものができない時、fetch は TypeError を出す
  if (!navigator.onLine || e instanceof TypeError) return t.errors.offline;
  return t.errors.failed;
}

// サーバーアクションを呼ぶ時に、これで包む。
// 電波が切れた時などは、呼び出しがエラーを投げて画面ごとエラー画面に変わり、書いた内容も消えてしまう。
// 投げるかわりに { error: "お知らせの文" } を返して、今の画面にそのまま出せるようにする。
// 使い方：const r = await safely(() => cancelTrade(id));
export function useSafely() {
  const t = useT();
  return async <T,>(run: () => Promise<T>): Promise<T | { error: string }> => {
    try {
      return await run();
    } catch (e) {
      unstable_rethrow(e); // redirect() も投げるしくみで動いているので、止めずにそのまま通す
      console.error(e);
      return { error: reason(e, t) };
    }
  };
}
