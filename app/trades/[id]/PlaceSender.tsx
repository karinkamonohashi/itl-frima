"use client";

import { useState } from "react";
import FloorMap, { type Pin } from "@/components/FloorMap";
import { createClient } from "@/lib/supabase/client";
import type { Message } from "@/lib/trades";
import { useT } from "@/components/LangProvider";
import { dict } from "@/lib/i18n";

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
  const t = useT();

  async function send() {
    if (!pin || sending) return;
    setSending(true);
    setError(null);
    // 補足が空のときの決まり文句は日本語で保存し、英語の画面では表示のときに訳す
    const body = `📍 ${note.trim() || dict("ja").place.defaultNote}`;
    const { data, error } = await createClient()
      .from("messages")
      .insert({ transaction_id: tradeId, body, kind: "place", pin_x: pin.x, pin_y: pin.y })
      .select("id, transaction_id, sender_id, body, kind, pin_x, pin_y, photo, created_at")
      .single();
    setSending(false);
    if (error) {
      setError(t.common.sendFailed);
      return;
    }
    onSent(data as Message);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 md:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label={t.place.title}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-background p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl md:max-w-md md:rounded-3xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-bold">{t.place.title}</h2>
          <button onClick={onClose} aria-label={t.common.close} className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <p className="mt-1 text-xs text-zinc-500">{t.place.lead}</p>

        <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-100 p-2 dark:border-zinc-800 dark:bg-zinc-900">
          <FloorMap pin={pin} onPick={setPin} />
        </div>

        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={60}
          placeholder={t.place.notePh}
          className="field mt-3 h-12 w-full rounded-xl px-3.5 text-base"
        />
        <p className="mt-2 text-xs text-zinc-500">{t.place.otherFloors}</p>
        {error && <p className="mt-2 text-sm text-red-700 dark:text-red-400">{error}</p>}

        <div className="mt-3 flex gap-2">
          <button onClick={onClose} className="h-12 flex-1 rounded-xl border border-zinc-300 text-sm font-bold dark:border-zinc-700">
            {t.common.cancel}
          </button>
          <button
            onClick={send}
            disabled={!pin || sending}
            className="h-12 flex-1 rounded-xl bg-brand-700 text-sm font-bold text-white transition active:scale-[0.99] disabled:opacity-40 dark:bg-brand-400 dark:text-brand-950"
          >
            {sending ? t.common.sending : pin ? t.place.sendThis : t.place.tapMap}
          </button>
        </div>
      </div>
    </div>
  );
}
