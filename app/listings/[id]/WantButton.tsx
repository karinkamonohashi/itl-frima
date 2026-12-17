"use client";

import { useState } from "react";

export default function WantButton({ status }: { status: "open" | "reserved" | "sold" | "hidden" }) {
  const [sent, setSent] = useState(false);
  const disabled = status !== "open" || sent;
  const label =
    status === "sold" || status === "hidden" ? "現在は取引できません" : status === "reserved" ? "ほかの人と取引中です" : sent ? "リクエストを送りました（試作）" : "欲しい！";

  return (
    <div className="fixed inset-x-0 bottom-16 z-10 border-t border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
      <div className="mx-auto max-w-3xl">
        <button
          onClick={() => setSent(true)}
          disabled={disabled}
          className="w-full rounded-full bg-emerald-700 py-3 font-bold text-white disabled:bg-zinc-400 dark:bg-emerald-500 dark:text-zinc-950 dark:disabled:bg-zinc-700 dark:disabled:text-zinc-300"
        >
          {label}
        </button>
        {sent && (
          <p className="mt-2 text-center text-xs text-zinc-500">
            試作版なので、実際には送られていません。
          </p>
        )}
      </div>
    </div>
  );
}
