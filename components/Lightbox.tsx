"use client";

import { useEffect, type ReactNode } from "react";

// 画面いっぱいに大きく見せる黒い幕。背景か × を押すと閉じる（Esc キーでも閉じる）
export default function Lightbox({ onClose, children, label }: { onClose: () => void; children: ReactNode; label: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    // 後ろのページがスクロールしないようにする
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-label={label}
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-3"
    >
      <button
        onClick={onClose}
        aria-label="閉じる"
        className="absolute right-3 top-[calc(0.75rem+env(safe-area-inset-top))] flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-2xl text-white"
      >
        ×
      </button>
      <div onClick={(e) => e.stopPropagation()} className="flex max-h-full w-full flex-col items-center">
        {children}
      </div>
    </div>
  );
}
