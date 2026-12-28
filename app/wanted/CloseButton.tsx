"use client";

import { useState, useTransition } from "react";
import { closeWanted } from "./actions";
import { useT } from "@/components/LangProvider";

// 自分の「探しています」を閉じるボタン（見つかったとき）
export default function CloseButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const t = useT();
  return (
    <>
      <button
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await closeWanted(id);
            if (r.error) setError(r.error);
          })
        }
        className="tap flex h-10 w-full items-center justify-center rounded-full border border-zinc-300 px-4 text-sm font-bold transition active:scale-[0.98] disabled:opacity-50 dark:border-zinc-700"
      >
        {t.wanted.close}
      </button>
      {error && <p className="mt-1 text-xs text-red-700 dark:text-red-400">{error}</p>}
    </>
  );
}
