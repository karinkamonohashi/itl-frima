"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setLang } from "@/app/lang/actions";
import { useLang } from "./LangProvider";
import { useSafely } from "@/lib/use-safely";
import type { Lang } from "@/lib/i18n";

const OPTIONS: { value: Lang; label: string }[] = [
  { value: "ja", label: "日本語" },
  { value: "en", label: "English" },
];

// 日本語 / English の切り替え。今の言語が選ばれた状態で表示する
export default function LangSwitch({ className = "" }: { className?: string }) {
  const lang = useLang();
  const router = useRouter();
  const safely = useSafely();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <div role="group" aria-label="Language" className={`inline-flex rounded-full border border-zinc-300 p-0.5 dark:border-zinc-700 ${className}`}>
        {OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            lang={o.value}
            aria-pressed={lang === o.value}
            disabled={pending}
            onClick={() =>
              start(async () => {
                const r = await safely(() => setLang(o.value));
                setError(r?.error ?? null);
                if (!r?.error) router.refresh();
              })
            }
            className={`h-8 rounded-full px-3 text-xs ${
              lang === o.value ? "bg-brand-700 font-semibold text-white dark:bg-brand-400 dark:text-brand-950" : "text-zinc-600 dark:text-zinc-300"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-1 max-w-56 text-xs text-red-700 dark:text-red-400">{error}</p>}
    </div>
  );
}
