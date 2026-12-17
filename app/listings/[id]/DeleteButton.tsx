"use client";

import { useState, useTransition } from "react";
import { deleteListing } from "./actions";

export default function DeleteButton({ id }: { id: string }) {
  const [asking, setAsking] = useState(false);
  const [pending, start] = useTransition();

  if (!asking) {
    return (
      <button onClick={() => setAsking(true)} className="text-sm text-red-700 underline dark:text-red-400">
        この出品を削除する
      </button>
    );
  }
  return (
    <div className="rounded-lg border border-red-300 p-3 text-sm dark:border-red-900">
      <p>この出品を削除しますか？削除すると元に戻せません。</p>
      <div className="mt-2 flex gap-3">
        <button
          disabled={pending}
          onClick={() => start(() => deleteListing(id))}
          className="rounded-full bg-red-700 px-4 py-1.5 font-bold text-white disabled:opacity-50"
        >
          {pending ? "削除中…" : "削除する"}
        </button>
        <button onClick={() => setAsking(false)} className="underline">
          やめる
        </button>
      </div>
    </div>
  );
}
