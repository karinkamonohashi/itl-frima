"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useT } from "./LangProvider";

// 画面いっぱいに大きく見せる黒い幕。
// どこを押しても閉じる（× を探さなくていい）。スマホの「戻る」やスワイプで戻っても閉じる。
// 中の矢印ボタンなど、押しても閉じたくないものは e.stopPropagation() する。
export default function Lightbox({ onClose, children, label }: { onClose: () => void; children: ReactNode; label: string }) {
  const t = useT();
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    // 履歴を1つ積んでおき、「戻る」でこの幕だけ閉じる（前のページに戻ってしまわないように）
    window.history.pushState(null, "", window.location.href);
    const onPop = () => onCloseRef.current();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && window.history.back();
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    // 後ろのページがスクロールしないようにする
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, []);

  // 閉じるときは「戻る」と同じにする（積んだ履歴を消すため）
  const close = () => window.history.back();

  return (
    <div
      role="dialog"
      aria-label={label}
      onClick={close}
      className="fixed inset-0 z-[60] flex cursor-zoom-out flex-col items-center justify-center bg-black/90 p-3"
    >
      <button
        onClick={close}
        aria-label={t.common.close}
        className="absolute right-3 top-[calc(0.75rem+env(safe-area-inset-top))] flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-2xl text-white"
      >
        ×
      </button>
      {children}
      <p className="mt-3 text-xs text-white/60">{t.common.tapToClose}</p>
    </div>
  );
}
