"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Message } from "@/lib/trades";
import FloorMap from "@/components/FloorMap";
import PlaceSender from "./PlaceSender";
import Lightbox from "@/components/Lightbox";
import { useLang } from "@/components/LangProvider";
import { dict, messageText, PHOTO_BODY } from "@/lib/i18n";
import { CHAT_PHOTO_BUCKET } from "@/lib/photos";
import { shrinkImage } from "@/lib/shrink-image";
import { isDemo } from "@/lib/demo";

const COLS = "id, transaction_id, sender_id, body, kind, pin_x, pin_y, photo, created_at";

// 取引のチャット。新しいメッセージは Supabase Realtime で即座に届く
export default function Chat({
  tradeId,
  userId,
  initial,
  canSend,
  suggestions = [],
  top,
}: {
  tradeId: string;
  userId: string;
  initial: Message[];
  canSend: boolean;
  suggestions?: string[]; // 押すと入力欄に入る定型文（自動では送らない）
  top?: React.ReactNode; // メッセージの上に出す、取引の説明やボタン
}) {
  const [messages, setMessages] = useState<Message[]>(initial);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const [bigPlace, setBigPlace] = useState<Message | null>(null); // 押して大きく見ている地図
  const [bigPhoto, setBigPhoto] = useState<string | null>(null); // 押して大きく見ている写真（置き場のパス）
  const [photoBusy, setPhotoBusy] = useState(false);
  // 写真は非公開の置き場にあるので、1時間だけ使える URL（署名つき URL）をもらって表示する
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const asked = useRef(new Set<string>());
  const renewedAt = useRef(new Map<string, number>()); // 写真ごとに、最後に券を取り直した時刻（ページを開いてからのミリ秒）
  const fileInput = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const lang = useLang();
  const t = dict(lang);
  const locale = lang === "en" ? "en-US" : "ja-JP";
  const pane = useRef<HTMLDivElement>(null); // スクロールするチャットの欄
  const content = useRef<HTMLDivElement>(null); // 欄の中身（写真が読み込まれると高さが変わる）
  const input = useRef<HTMLInputElement>(null);
  // 今いちばん下（最新のメッセージ）を見ているか。上の方を読んでいるときは、新しいメッセージが来ても画面を動かさない
  const atBottom = useRef(true);
  const [unread, setUnread] = useState(0); // 上を読んでいるあいだに届いた、まだ見ていないメッセージの数

  function scrollToBottom(smooth = false) {
    const el = pane.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }

  // この取引の「まだメールしていないお知らせ」を取り消す（開いて読んだ人には、メールを送らない）
  function markSeen() {
    // .then() をつけないと送られない（Supabase の rpc は、結果を待つときに初めて送る作り）
    void createClient().rpc("mark_notifications_seen", { p_kind: "trade", p_ref: tradeId }).then(() => {});
  }

  // メッセージを足す（重なりはのぞいて、時刻の順に並べる）。
  // 自分が送ったときと、いちばん下を見ているときだけ下へ進む。上を読んでいるときは「新しいメッセージ」ボタンを出す
  const shownIds = useRef(new Set(initial.map((m) => m.id))); // もう画面にあるメッセージ（同じものを2回足さないため）
  function addMessages(list: Message[]) {
    const added = list.filter((m) => !shownIds.current.has(m.id));
    if (!added.length) return;
    added.forEach((m) => shownIds.current.add(m.id));
    setMessages((prev) => [...prev, ...added].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)));
    if (atBottom.current || added.some((m) => m.sender_id === userId)) {
      requestAnimationFrame(() => scrollToBottom());
    } else {
      setUnread((n) => n + added.length);
    }
    // アプリからのお知らせ（承認・受け渡し・中止など）が来たら、取引の状態が変わっている。
    // 上の説明・ボタン・入力欄はサーバーが作るので、取り直す
    if (added.some((m) => m.kind === "system")) router.refresh();
  }
  const onIncoming = useEffectEvent((m: Message) => {
    addMessages([m]);
    // 画面で見えたので、この取引のお知らせメールは送らなくてよい。
    // ただし、タブを開いたまま別のタブやアプリを見ているときは「見た」にしない（メールで知らせる）
    if (m.sender_id !== userId && document.visibilityState === "visible") markSeen();
  });

  // 抜けているメッセージを取りに行く。
  // 一度開いた画面は裏に残るので、開き直しても initial は最初の1回しか使われない。
  // Realtime も、画面を離れているあいだや、通信が切れているあいだの分は届けてくれない。
  // 「見た」にするのは、取り直せたあとだけ（見えていないメッセージを、見たことにしないため）
  const catchUp = useEffectEvent(async () => {
    let query = createClient().from("messages").select(COLS).eq("transaction_id", tradeId);
    // 持っている中でいちばん新しい時刻の、1分前から取る（同じころに届いた分を落とさないため。重なりは上でのぞく）
    const last = messages.at(-1);
    if (last) query = query.gte("created_at", new Date(Date.parse(last.created_at) - 60 * 1000).toISOString());
    const { data, error } = await query.order("created_at", { ascending: true }).limit(500);
    if (error) return;
    addMessages(data as Message[]);
    if (document.visibilityState === "visible") markSeen();
  });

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
            onIncoming(payload.new as Message);
          },
        )
        .subscribe((status) => {
          // つながったとき（切れて、つながり直したときも）
          if (status === "SUBSCRIBED") void catchUp();
        });
    })();

    // 画面を離れたら購読をやめる（やめないと通信が積み重なる）
    return () => {
      closed = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [tradeId]);

  // 開いたときと、裏にしていたタブやアプリに戻ってきたときに、最新にして「見た」にする
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void catchUp();
    };
    onVisible();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  // 開いたときは、いちばん下（最新）を見せる。
  // ただし、まだ誰も話していない取引は、上の説明（やること・支払いの手順）から見せる
  useEffect(() => {
    if (initial.some((m) => m.kind !== "system")) scrollToBottom();
    else atBottom.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 開いたときに1回だけ
  }, []);

  // チャットの欄をスクロールするたびに「いちばん下を見ているか」を調べる（下から 80px 以内なら下にいる）
  function onPaneScroll() {
    const el = pane.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    atBottom.current = near;
    if (near) setUnread(0);
  }

  // 写真が読み込まれたり、入力欄の高さが変わったりして欄の大きさが変わったとき、
  // いちばん下を見ていたなら、そのまま下にくっついておく（最新が隠れないように）
  useEffect(() => {
    const ro = new ResizeObserver(() => {
      if (atBottom.current) scrollToBottom();
    });
    if (pane.current) ro.observe(pane.current);
    if (content.current) ro.observe(content.current);
    return () => ro.disconnect();
  }, []);

  // まだ URL をもらっていない写真の分だけ、まとめて頼む（見られるかどうかは置き場のルールが判定する）
  useEffect(() => {
    const need = messages
      .map((m) => (m.kind === "photo" ? m.photo : null))
      .filter((p): p is string => !!p && !asked.current.has(p));
    if (!need.length) return;
    need.forEach((p) => asked.current.add(p));
    void createClient()
      .storage.from(CHAT_PHOTO_BUCKET)
      .createSignedUrls(need, 60 * 60)
      .then(({ data }) => {
        const add: Record<string, string> = {};
        for (const d of data ?? []) if (d.path && d.signedUrl) add[d.path] = d.signedUrl;
        setPhotoUrls((prev) => ({ ...prev, ...add }));
      });
  }, [messages]);

  // 写真が表示できなかったとき（券の1時間が切れたときなど）は、新しい券をもらってもう一度表示する。
  // 本当に見られない写真で何度も頼み続けないように、同じ写真の取り直しは1分に1回まで
  function renewPhoto(path: string, now: number) {
    const last = renewedAt.current.get(path) ?? 0;
    if (last && now - last < 60 * 1000) return;
    renewedAt.current.set(path, now);
    void createClient()
      .storage.from(CHAT_PHOTO_BUCKET)
      .createSignedUrl(path, 60 * 60)
      .then(({ data }) => {
        if (data?.signedUrl) setPhotoUrls((prev) => ({ ...prev, [path]: data.signedUrl }));
      });
  }

  // 写真を選んだら：小さくする → 置き場に入れる → メッセージとして送る
  async function sendPhoto(file: File) {
    if (photoBusy) return;
    setPhotoBusy(true);
    setError(null);
    const supabase = createClient();
    const path = `${tradeId}/${userId}/${crypto.randomUUID()}.jpg`;
    try {
      const blob = await shrinkImage(file);
      const up = await supabase.storage.from(CHAT_PHOTO_BUCKET).upload(path, blob, { contentType: "image/jpeg" });
      if (up.error) throw up.error;
      const { data, error } = await supabase
        .from("messages")
        .insert({ transaction_id: tradeId, body: PHOTO_BODY, kind: "photo", photo: path })
        .select(COLS)
        .single();
      if (error) {
        // メッセージにできなかった写真は、置き場から消しておく（ゴミを残さない）
        void supabase.storage.from(CHAT_PHOTO_BUCKET).remove([path]);
        const tooMany = messages.filter((m) => m.kind === "photo").length >= 30;
        setError(tooMany ? t.chat.photoLimit : t.chat.photoFailed);
        return;
      }
      addMessages([data as Message]);
    } catch (e) {
      console.error("chat photo failed", e);
      setError(t.chat.photoFailed);
    } finally {
      setPhotoBusy(false);
    }
  }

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
      .select(COLS)
      .single();
    setSending(false);
    if (error) {
      setError(t.common.sendFailed);
      return;
    }
    setText("");
    addMessages([data as Message]);
  }

  const accepted = messages.some((m) => m.kind === "system" && m.body.startsWith("🤝"));

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <div className="relative mt-1 min-h-0 flex-1">
      <div ref={pane} onScroll={onPaneScroll} className="h-full overflow-y-auto overscroll-contain pt-3">
      <div ref={content} className="pb-3">
      {top}
      <div className="space-y-2">
        {messages.length === 0 && (
          <p className="py-4 text-center text-sm text-zinc-500">
            {canSend ? t.chat.emptyAccepted : t.chat.emptyRequested}
          </p>
        )}
        {messages.map((m) => {
          if (m.kind === "system") {
            // 「リクエストが送信されました（📩）」は、承認を待っているあいだだけ出す。承認（🤝）された後は、もういらない
            if (accepted && m.body.startsWith("📩")) return null;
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
                    className="relative block w-full bg-black"
                  >
                    <FloorMap pin={{ x: m.pin_x, y: m.pin_y }} small />
                    <span className="absolute top-2 right-2 rounded-full bg-zinc-700 px-1.5 py-0.5 text-xs text-white">{t.common.zoom}</span>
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
          const time = new Date(m.created_at).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
          if (m.kind === "photo" && m.photo) {
            // 写真：吹き出しの代わりに角丸の写真。押すと大きく見られる
            const url = photoUrls[m.photo];
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className="w-40 sm:w-48">
                  <button
                    type="button"
                    onClick={() => url && setBigPhoto(m.photo ?? null)}
                    aria-label={t.common.zoom}
                    className={`block aspect-[3/4] w-full overflow-hidden rounded-2xl bg-zinc-100 ring-1 dark:bg-zinc-900 ${mine ? "rounded-br-sm ring-brand-700" : "rounded-bl-sm ring-zinc-300 dark:ring-zinc-700"}`}
                  >
                    {url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- 期限つき URL なので画像の最適化は使わない
                      <img src={url} alt={t.chat.photoAlt} onError={(e) => renewPhoto(m.photo!, e.timeStamp)} className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full items-center justify-center text-xs text-zinc-500" role="status">
                        {t.chat.photoLoading}
                      </span>
                    )}
                  </button>
                  <div className={`mt-0.5 text-xs text-zinc-500 ${mine ? "text-right" : ""}`}>{time}</div>
                </div>
              </div>
            );
          }
          return (
            <div
              key={m.id}
              data-guide={mine ? "mine" : undefined}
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
                  {time}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      </div>
      </div>

      {/* 上を読んでいるあいだに届いたメッセージのお知らせ。押すといちばん下へ */}
      {unread > 0 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center">
          <button
            type="button"
            onClick={() => {
              scrollToBottom(true);
              setUnread(0);
            }}
            className="pointer-events-auto flex h-9 items-center gap-1 rounded-full bg-brand-700 px-4 text-sm font-semibold text-white shadow-lg dark:bg-brand-500 dark:text-zinc-950"
          >
            {t.chat.newMessages(unread)}
            <span aria-hidden>↓</span>
          </button>
        </div>
      )}
      </div>
      {canSend && (
        <div className="-mx-4 shrink-0 border-t border-zinc-200 bg-background px-4 pb-2 pt-2 dark:border-zinc-800">
          {/* 場所を送るボタンは定型文と同じ列に入れて、入力欄まわりを小さく保つ（メッセージが見やすいように） */}
          <div data-guide="suggest" className="-mx-4 mb-2 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]">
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
            {/* 写真ボタン：押すとスマホの写真を選ぶ画面（カメラも選べる）が開く。
                デモ版では、だれでもファイルを置けてしまうので出さない */}
            {!isDemo && (
              <>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) void sendPhoto(f);
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  disabled={photoBusy}
                  aria-label={photoBusy ? t.chat.sendingPhoto : t.chat.sendPhoto}
                  title={t.chat.sendPhoto}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-300 text-zinc-600 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300"
                >
                  {photoBusy ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
                  ) : (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                      <circle cx="12" cy="13" r="3.5" />
                    </svg>
                  )}
                </button>
              </>
            )}
            <input
              ref={input}
              data-guide="chat-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={1000}
              placeholder={t.chat.placeholder}
              className="h-10 min-w-0 flex-1 rounded-full border border-zinc-300 bg-white px-4 text-base dark:border-zinc-700 dark:bg-zinc-900"
            />
            <button
              data-guide="chat-send"
              disabled={sending || !text.trim()}
              className="h-10 rounded-full bg-brand-700 px-4 text-sm font-semibold text-white disabled:opacity-40 dark:bg-brand-500 dark:text-zinc-950"
            >
              {t.common.send}
            </button>
          </form>
        </div>
      )}
      {error && (
        <p className="shrink-0 pb-2 text-sm text-red-700 dark:text-red-400">{error}</p>
      )}
      {bigPlace && bigPlace.pin_x != null && bigPlace.pin_y != null && (
        <Lightbox label={t.chat.mapTitle} onClose={() => setBigPlace(null)}>
          <div className="w-full max-w-md overflow-hidden rounded-xl bg-black">
            <FloorMap pin={{ x: bigPlace.pin_x, y: bigPlace.pin_y }} large />
          </div>
          <p className="mt-3 text-center text-sm text-white">{messageText(bigPlace, lang)}{t.chat.campus}</p>
        </Lightbox>
      )}
      {bigPhoto && photoUrls[bigPhoto] && (
        <Lightbox label={t.chat.photoTitle} onClose={() => setBigPhoto(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- 期限つき URL なので画像の最適化は使わない */}
          <img src={photoUrls[bigPhoto]} alt={t.chat.photoAlt} onError={(e) => renewPhoto(bigPhoto, e.timeStamp)} className="max-h-[85vh] max-w-full rounded-lg object-contain" />
        </Lightbox>
      )}
      {placing && (
        <PlaceSender
          tradeId={tradeId}
          onClose={() => setPlacing(false)}
          onSent={(m) => {
            setPlacing(false);
            addMessages([m]);
          }}
        />
      )}
    </section>
  );
}
