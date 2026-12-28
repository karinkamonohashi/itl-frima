"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { MAX_PHOTOS, PHOTO_BUCKET, photoUrl } from "@/lib/photos";
import { useT } from "./LangProvider";
import { shrinkImage as shrink } from "@/lib/shrink-image";

// saved = 前に保存した写真（編集のとき）。外しても、保存するまでは置き場から消さない
type Item = { key: string; preview: string; path?: string; failed?: boolean; saved?: boolean };

// 出品フォームの写真欄。選んだらすぐ Storage に送り、保存先のパスを hidden の photos に入れる
export default function PhotoPicker({
  onBusyChange,
  initial = [],
}: {
  onBusyChange?: (busy: boolean) => void;
  initial?: string[];
}) {
  const [items, setItems] = useState<Item[]>(() =>
    initial.map((path) => ({ key: path, preview: photoUrl(path), path, saved: true })),
  );
  const [error, setError] = useState<string | null>(null);
  const t = useT();
  const fileInput = useRef<HTMLInputElement>(null);

  const busy = items.some((i) => !i.path && !i.failed);
  useEffect(() => onBusyChange?.(busy), [busy, onBusyChange]);

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const room = MAX_PHOTOS - items.filter((i) => !i.failed).length;
    const picked = Array.from(files).slice(0, room);
    if (files.length > room) setError(t.photos.max(MAX_PHOTOS));

    const supabase = createClient();
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    if (!uid) {
      setError(t.photos.login);
      return;
    }

    const fresh = picked.map((f) => ({ key: crypto.randomUUID(), preview: URL.createObjectURL(f), file: f }));
    setItems((prev) => [...prev.filter((i) => !i.failed), ...fresh.map(({ key, preview }) => ({ key, preview }))]);

    await Promise.all(
      fresh.map(async ({ key, file }) => {
        try {
          const blob = await shrink(file);
          const path = `${uid}/${crypto.randomUUID()}.jpg`;
          const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: "image/jpeg" });
          if (error) throw error;
          setItems((prev) => prev.map((i) => (i.key === key ? { ...i, path } : i)));
        } catch (e) {
          console.error("photo upload failed", e);
          setError(t.photos.uploadFailed);
          setItems((prev) => prev.map((i) => (i.key === key ? { ...i, failed: true } : i)));
        }
      }),
    );
  }

  function remove(item: Item) {
    setItems((prev) => prev.filter((i) => i.key !== item.key));
    if (item.saved) return; // 前に保存した写真は、編集を保存したときにサーバーが消す
    URL.revokeObjectURL(item.preview);
    // 今回送った写真なら、置き場からも消す（失敗しても出品には影響しない）
    if (item.path) void createClient().storage.from(PHOTO_BUCKET).remove([item.path]);
  }

  // 押した写真を1枚目（表紙）にする
  function makeCover(item: Item) {
    setItems((prev) => [item, ...prev.filter((i) => i.key !== item.key)]);
  }

  const paths = items.filter((i) => i.path).map((i) => i.path!);
  const shown = items.filter((i) => !i.failed);

  return (
    <div>
      <input type="hidden" name="photos" value={JSON.stringify(paths)} />
      <div className="grid grid-cols-4 gap-2 sm:max-w-md">
        {shown.map((item, idx) => (
          <div key={item.key} className="relative aspect-[3/4] overflow-hidden rounded-lg bg-zinc-200 ring-1 ring-black/5 dark:bg-zinc-800 dark:ring-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element -- 手元のプレビュー画像 */}
            <img src={item.preview} alt={t.photos.alt(idx + 1)} className={`h-full w-full object-cover ${item.path ? "" : "opacity-50"}`} />
            {!item.path && (
              <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white drop-shadow">{t.common.sending}</span>
            )}
            {idx === 0 ? (
              <span className="absolute bottom-0 left-0 right-0 bg-brand-700/90 py-0.5 text-center text-xs font-bold text-white">{t.photos.cover}</span>
            ) : (
              <button
                type="button"
                onClick={() => makeCover(item)}
                className="absolute bottom-0 left-0 right-0 bg-black/60 py-0.5 text-center text-xs text-white"
              >
                {t.photos.makeCover}
              </button>
            )}
            <button
              type="button"
              onClick={() => remove(item)}
              aria-label={t.photos.remove}
              className="tap absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm"
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
        ))}
        {shown.length < MAX_PHOTOS && (
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="flex aspect-[3/4] flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-zinc-300 bg-zinc-50 text-xs font-bold text-zinc-600 transition hover:border-zinc-400 active:scale-[0.98] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400"
          >
            {/* カメラの絵 */}
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
            {t.photos.add}
          </button>
        )}
      </div>
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          void add(e.target.files);
          e.target.value = ""; // 同じ写真をもう一度選べるように
        }}
      />
      <p className="mt-2 text-xs leading-relaxed text-zinc-500">
        {t.photos.hint(MAX_PHOTOS)}
      </p>
      {error && <p className="mt-1 text-xs text-red-700 dark:text-red-400">{error}</p>}
    </div>
  );
}
