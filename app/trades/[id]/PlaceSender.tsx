"use client";

import { useState } from "react";
import FloorMap from "@/components/FloorMap";
import type { Pin } from "@/lib/floor-map";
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
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-background p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:max-w-md md:rounded-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-bold">{t.place.title}</h2>
          <button onClick={onClose} aria-label={t.common.close} className="px-2 text-xl text-zinc-500">
            ×
          </button>
        </div>
        <p className="mt-1 text-xs text-zinc-500">{t.place.lead}</p>

        <div className="mt-3 overflow-hidden rounded-xl border border-zinc-200 bg-black dark:border-zinc-800">
          <FloorMap pin={pin} onPick={setPin} />
        </div>
        {/* 地図の中の文字は日本語なので、英語の画面では訳を添える */}
        {t.place.mapWords && <p className="mt-2 text-xs text-zinc-500">{t.place.mapWords}</p>}

        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={60}
          placeholder={t.place.notePh}
          className="mt-3 h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-base dark:border-zinc-700 dark:bg-zinc-900"
        />
        <p className="mt-2 text-xs text-zinc-500">{t.place.otherFloors}</p>
        {error && <p className="mt-2 text-sm text-red-700 dark:text-red-400">{error}</p>}

        <div className="mt-3 flex gap-2">
          <button onClick={onClose} className="h-11 flex-1 rounded-lg border border-zinc-300 text-sm dark:border-zinc-700">
            {t.common.cancel}
          </button>
          <button
            onClick={send}
            disabled={!pin || sending}
            className="h-11 flex-1 rounded-lg bg-brand-700 text-sm font-semibold text-white disabled:opacity-40 dark:bg-brand-500 dark:text-zinc-950"
          >
            {sending ? t.common.sending : pin ? t.place.sendThis : t.place.tapMap}
          </button>
        </div>
      </div>
    </div>
  );
}
