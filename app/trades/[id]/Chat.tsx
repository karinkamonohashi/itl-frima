"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Message } from "@/lib/trades";

// 取引のチャット。新しいメッセージは Supabase Realtime で即座に届く
export default function Chat({
  tradeId,
  userId,
  initial,
  canSend,
}: {
  tradeId: string;
  userId: string;
  initial: Message[];
  canSend: boolean;
}) {
  const [messages, setMessages] = useState<Message[]>(initial);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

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
          { event: "INSERT", schema: "public", table: "messages", filter: `transaction_id=eq.${tradeId}` },
          (payload) => {
            const m = payload.new as Message;
            setMessages((prev) => (prev.some((p) => p.id === m.id) ? prev : [...prev, m]));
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
      .select("id, transaction_id, sender_id, body, created_at")
      .single();
    setSending(false);
    if (error) {
      setError("送れませんでした。もう一度お試しください。");
      return;
    }
    setText("");
    setMessages((prev) => (prev.some((p) => p.id === data.id) ? prev : [...prev, data as Message]));
  }

  return (
    <section>
      <div className="space-y-2">
        {messages.length === 0 && (
          <p className="py-4 text-center text-sm text-zinc-500">
            {canSend ? "受け渡しの日時と場所を決めましょう。" : "承認されるとチャットできます。"}
          </p>
        )}
        {messages.map((m) => {
          const mine = m.sender_id === userId;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm ${
                  mine ? "rounded-br-sm bg-emerald-700 text-white dark:bg-emerald-600" : "rounded-bl-sm bg-zinc-100 dark:bg-zinc-800"
                }`}
              >
                {m.body}
                <div className={`mt-0.5 text-right text-[10px] ${mine ? "text-emerald-100" : "text-zinc-500"}`}>
                  {new Date(m.created_at).toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      {canSend && (
        <form onSubmit={send} className="sticky bottom-16 mt-3 flex gap-2 bg-white/95 py-2 dark:bg-zinc-950/95">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={1000}
            placeholder="メッセージ"
            className="min-w-0 flex-1 rounded-full border border-zinc-300 bg-white px-4 py-2.5 text-base dark:border-zinc-700 dark:bg-zinc-900"
          />
          <button disabled={sending || !text.trim()} className="rounded-full bg-emerald-700 px-4 font-bold text-white disabled:opacity-40 dark:bg-emerald-500 dark:text-zinc-950">
            送信
          </button>
        </form>
      )}
      {error && <p className="text-sm text-red-700 dark:text-red-400">{error}</p>}
    </section>
  );
}
