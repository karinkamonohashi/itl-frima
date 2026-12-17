"use client";

import { useState } from "react";
import FloorMap, { type Pin } from "@/components/FloorMap";
import { createClient } from "@/lib/supabase/client";
import type { Message } from "@/lib/trades";

// 待ち合わせ場所を送る画面。1階の地図の好きなところを押して印を付け、ひとこと添えて送る
export default function PlaceSender({
  tradeId,
  onClose,
  onSent,
}: {
  tradeId: string;
  onClose: () => void;
  onSent: (m: Message) => void;
}) {
  const [pin, setPin] = useState<Pin | null>(null);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    if (!pin || sending) return;
    setSending(true);
    setError(null);
    const body = `📍 ${note.trim() || "ここで待ち合わせ"}`;
    const { data, error } = await createClient()
      .from("messages")
      .insert({ transaction_id: tradeId, body, kind: "place", pin_x: pin.x, pin_y: pin.y })
      .select("id, transaction_id, sender_id, body, kind, pin_x, pin_y, created_at")
      .single();
    setSending(false);
    if (error) {
      setError("送れませんでした。もう一度お試しください。");
      return;
    }
    onSent(data as Message);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 md:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label="待ち合わせ場所を送る"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-background p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:max-w-md md:rounded-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-bold">📍 待ち合わせ場所を送る</h2>
          <button onClick={onClose} aria-label="閉じる" className="px-2 text-xl text-zinc-500">
            ×
          </button>
        </div>
        <p className="mt-1 text-xs text-zinc-500">待ち合わせたいところを、地図で押してください。そこに 📍 の印が付きます（市ヶ谷田町キャンパス 1階）。</p>

        <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-100 p-2 dark:border-zinc-800 dark:bg-zinc-900">
          <FloorMap pin={pin} onPick={setPin} />
        </div>

        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={60}
          placeholder="ひとこと（例：エレベーターの横あたり）"
          className="mt-3 w-full rounded-full border border-zinc-300 bg-white px-4 py-2.5 text-base dark:border-zinc-700 dark:bg-zinc-900"
        />
        <p className="mt-2 text-xs text-zinc-500">1階以外の場所は、ふつうのメッセージで送ってね（例：3階の◯◯教室の前）。</p>
        {error && <p className="mt-2 text-sm text-red-700 dark:text-red-400">{error}</p>}

        <div className="mt-3 flex gap-2">
          <button onClick={onClose} className="flex-1 rounded-full border border-zinc-300 py-2.5 text-sm dark:border-zinc-700">
            やめる
          </button>
          <button
            onClick={send}
            disabled={!pin || sending}
            className="flex-1 rounded-full bg-brand-700 py-2.5 text-sm font-bold text-white disabled:opacity-40 dark:bg-brand-500 dark:text-zinc-950"
          >
            {sending ? "送っています…" : pin ? "この場所を送る" : "地図を押してね"}
          </button>
        </div>
      </div>
    </div>
  );
}
