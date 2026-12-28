"use client";

import { useState, useTransition } from "react";
import { deleteListing } from "./actions";
import { useT } from "@/components/LangProvider";

export default function DeleteButton({ id }: { id: string }) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const t = useT();

  if (!asking) {
    return (
      <button onClick={() => setAsking(true)} className="inline-flex h-11 items-center text-sm text-red-700 underline underline-offset-2 dark:text-red-400">
        {t.detail.deleteOpen}
      </button>
    );
  }
  return (
    <div className="w-full rounded-xl border border-red-300 p-3 text-sm dark:border-red-900">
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
              const r = await deleteListing(id);
              if (r?.error) setError(r.error);
            })
          }
          className="h-10 rounded-full bg-red-700 px-4 font-bold text-white disabled:opacity-50"
        >
          {pending ? t.detail.deleting : t.detail.delete}
        </button>
        <button onClick={() => setAsking(false)} className="h-10 px-2 underline">
          {t.common.cancel}
        </button>
      </div>
    </div>
  );
}
