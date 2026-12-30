"use client";

import { useState, useTransition } from "react";
import { deleteListing } from "./actions";
import { useT } from "@/components/LangProvider";
import { useSafely } from "@/lib/use-safely";

export default function DeleteButton({ id }: { id: string }) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const t = useT();
  const safely = useSafely();

  if (!asking) {
    return (
      <button onClick={() => setAsking(true)} className="text-sm text-red-700 underline dark:text-red-400">
        {t.detail.deleteOpen}
      </button>
    );
  }
  return (
    <div className="rounded-lg border border-red-300 p-3 text-sm dark:border-red-900">
      <p>{t.detail.deleteConfirm}</p>
      {error && (
        <p role="alert" className="mt-2 font-semibold text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
      <div className="mt-2 flex gap-3">
        <button
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await safely(() => deleteListing(id));
              if (r?.error) setError(r.error);
            })
          }
          className="rounded-full bg-red-700 px-4 py-1.5 font-bold text-white disabled:opacity-50"
        >
          {pending ? t.detail.deleting : t.detail.delete}
        </button>
        <button onClick={() => setAsking(false)} className="underline">
          {t.common.cancel}
        </button>
      </div>
    </div>
  );
}
