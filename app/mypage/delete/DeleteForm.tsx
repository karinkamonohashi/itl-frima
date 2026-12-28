"use client";

import { useActionState, useState } from "react";
import { deleteAccount, type DeleteState } from "./actions";
import { useT } from "@/components/LangProvider";

// 「確認しました」にチェックを入れたときだけ、退会ボタンが押せる
export default function DeleteForm() {
  const t = useT();
  const d = t.deleteAccount;
  const [agree, setAgree] = useState(false);
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteAccount, {});
  return (
    <form action={action} className="mt-6 space-y-4">
      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          name="agree"
          checked={agree}
          onChange={(e) => setAgree(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-red-700"
        />
        {d.agree}
      </label>
      {state.error && (
        <p role="alert" className="rounded-xl bg-red-100 px-4 py-3 text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
          {state.error}
        </p>
      )}
      <button
        disabled={!agree || pending}
        className="h-12 w-full rounded-xl bg-red-700 text-[15px] font-bold text-white transition active:scale-[0.99] disabled:opacity-40"
      >
        {pending ? d.pending : d.submit}
      </button>
    </form>
  );
}
