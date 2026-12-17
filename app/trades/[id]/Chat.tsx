"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Message } from "@/lib/trades";
import FloorMap from "@/components/FloorMap";
import PlaceSender from "./PlaceSender";
import Lightbox from "@/components/Lightbox";
import { useLang } from "@/components/LangProvider";
import { dict, messageText } from "@/lib/i18n";

// 取引のチャット。新しいメッセージは Supabase Realtime で即座に届く
export default function Chat({
  tradeId,
  userId,
  initial,
  canSend,
  suggestions = [],
}: {
  tradeId: string;
  userId: string;
  initial: Message[];
  canSend: boolean;
  suggestions?: string[]; // 押すと入力欄に入る定型文（自動では送らない）
}) {
  const [messages, setMessages] = useState<Message[]>(initial);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const [bigPlace, setBigPlace] = useState<Message | null>(null); // 押して大きく見ている地図
  const lang = useLang();
  const t = dict(lang);
  const locale = lang === "en" ? "en-US" : "ja-JP";
  const bottom = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  // 定型文を入力欄に入れる。送るのは自分で「送信」を押したときだけ
  function pickSuggestion(s: string) {
    setText((prev) => (prev.trim() ? `${prev} ${s}` : s));
    input.current?.focus();
  }

  // 新しいメッセージを受け取る
  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let closed = false;

    (async () => {
      // ログイン情報を読み込んでから購読する（読めるかどうかは RLS が判定する）
      const { data } = await supabase.auth.getSession();
      if (data.session) supabase.realtime.setAuth(data.session.access_token);
      if (closed) return;
      channel = supabase
        .channel(`trade-${tradeId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `transaction_id=eq.${tradeId}`,
          },
          (payload) => {
            const m = payload.new as Message;
            setMessages((prev) =>
              prev.some((p) => p.id === m.id) ? prev : [...prev, m],
            );
          },
        )
        .subscribe();
    })();

    // 画面を離れたら購読をやめる（やめないと通信が積み重なる）
    return () => {
      closed = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [tradeId]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("messages")
      .insert({ transaction_id: tradeId, body })
      .select("id, transaction_id, sender_id, body, kind, pin_x, pin_y, created_at")
      .single();
    setSending(false);
    if (error) {
      setError(t.common.sendFailed);
      return;
    }
    setText("");
    setMessages((prev) =>
      prev.some((p) => p.id === data.id) ? prev : [...prev, data as Message],
    );
  }

  return (
    <section>
      <div className="space-y-2">
        {messages.length === 0 && (
          <p className="py-4 text-center text-sm text-zinc-500">
            {canSend ? t.chat.emptyAccepted : t.chat.emptyRequested}
          </p>
        )}
        {messages.map((m) => {
          if (m.kind === "system") {
            // アプリからのお知らせ：真ん中に灰色で
            return (
              <p
                key={m.id}
                className="mx-auto max-w-[90%] py-1 text-center text-xs leading-relaxed text-zinc-500"
              >
                <span className="inline-block rounded-2xl bg-zinc-100 px-3 py-1 dark:bg-zinc-900">
                  {messageText(m, lang)}
                </span>
              </p>
            );
          }
          const mine = m.sender_id === userId;
          if (m.kind === "place" && m.pin_x != null && m.pin_y != null) {
            // 待ち合わせ場所：小さい地図＋ひとこと
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`w-36 overflow-hidden rounded-2xl ring-1 ${mine ? "rounded-br-sm ring-brand-700" : "rounded-bl-sm ring-zinc-300 dark:ring-zinc-700"}`}>
                  <button
                    type="button"
                    onClick={() => setBigPlace(m)}
                    aria-label={t.chat.viewMap}
                    className="relative block w-full bg-zinc-100 p-1.5 dark:bg-zinc-900"
                  >
                    <FloorMap pin={{ x: m.pin_x, y: m.pin_y }} small />
                    <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-1.5 py-0.5 text-xs text-white">{t.common.zoom}</span>
                  </button>
                  <div className={`px-3 py-1.5 text-sm ${mine ? "bg-brand-700 text-white dark:bg-brand-600" : "bg-zinc-100 dark:bg-zinc-800"}`}>
                    {messageText(m, lang)}
                    <div className={`mt-0.5 text-right text-xs ${mine ? "text-brand-100 dark:text-white" : "text-zinc-500"}`}>
                      {t.chat.floor1}{t.card.sep}{new Date(m.created_at).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}
                    </div>
                  </div>
                </div>
              </div>
            );
          }
          return (
            <div
              key={m.id}
              className={`flex ${mine ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm ${
                  mine
                    ? "rounded-br-sm bg-brand-700 text-white dark:bg-brand-600"
                    : "rounded-bl-sm bg-zinc-100 dark:bg-zinc-800"
                }`}
              >
                {messageText(m, lang)}
                <div
                  className={`mt-0.5 text-right text-xs ${mine ? "text-brand-100 dark:text-white" : "text-zinc-500"}`}
                >
                  {new Date(m.created_at).toLocaleTimeString(locale, {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      {canSend && (
        <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] -mx-4 mt-3 border-t border-zinc-200 bg-background px-4 pb-2 pt-2 md:bottom-0 dark:border-zinc-800">
          {/* 場所を送るボタンは定型文と同じ列に入れて、入力欄まわりを小さく保つ（メッセージが見やすいように） */}
          <div className="-mx-4 mb-2 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]">
            <button
              type="button"
              onClick={() => setPlacing(true)}
              className="flex h-8 shrink-0 items-center gap-1 rounded-full border border-rose-300 px-3 text-xs font-semibold text-rose-700 dark:border-rose-800 dark:text-rose-300"
            >
              {t.chat.sendPlace}
            </button>
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => pickSuggestion(s)}
                className="flex h-8 shrink-0 items-center rounded-full border border-zinc-300 px-3 text-xs text-zinc-700 dark:border-zinc-700 dark:text-zinc-300"
              >
                {s}
              </button>
            ))}
          </div>
          <form onSubmit={send} className="flex gap-2">
            <input
              ref={input}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={1000}
              placeholder={t.chat.placeholder}
              className="h-10 min-w-0 flex-1 rounded-full border border-zinc-300 bg-white px-4 text-base dark:border-zinc-700 dark:bg-zinc-900"
            />
            <button
              disabled={sending || !text.trim()}
              className="h-10 rounded-full bg-brand-700 px-4 text-sm font-semibold text-white disabled:opacity-40 dark:bg-brand-500 dark:text-zinc-950"
            >
              {t.common.send}
            </button>
          </form>
        </div>
      )}
      {error && (
        <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
      )}
      {bigPlace && bigPlace.pin_x != null && bigPlace.pin_y != null && (
        <Lightbox label={t.chat.mapTitle} onClose={() => setBigPlace(null)}>
          <div className="w-full max-w-md rounded-xl bg-zinc-100 p-2 dark:bg-zinc-900">
            <FloorMap pin={{ x: bigPlace.pin_x, y: bigPlace.pin_y }} large />
          </div>
          <p className="mt-3 text-center text-sm text-white">{messageText(bigPlace, lang)}{t.chat.campus}</p>
        </Lightbox>
      )}
      {placing && (
        <PlaceSender
          tradeId={tradeId}
          onClose={() => setPlacing(false)}
          onSent={(m) => {
            setPlacing(false);
            setMessages((prev) => (prev.some((p) => p.id === m.id) ? prev : [...prev, m]));
          }}
        />
      )}
    </section>
  );
}
