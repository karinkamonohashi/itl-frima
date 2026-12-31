"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Avatar from "@/components/Avatar";
import { useT } from "@/components/LangProvider";
import { DEMO_PHOTOS, isDemo } from "@/lib/demo";
import { keepOnError } from "@/lib/keep-on-error";
import { PHOTO_BUCKET, photoUrl } from "@/lib/photos";
import { squareImage } from "@/lib/shrink-image";
import { createClient } from "@/lib/supabase/client";
import { useSafely } from "@/lib/use-safely";
import { saveProfile, type ProfileState } from "./actions";

const field = "mt-2 h-12 w-full rounded-lg border border-zinc-300 bg-white px-3 text-base font-normal dark:border-zinc-700 dark:bg-zinc-900";
const label = "block text-sm font-semibold";
const hint = "mt-1.5 block text-xs font-normal text-zinc-500";
const small = "h-9 rounded-full border border-zinc-300 px-4 text-sm font-semibold dark:border-zinc-700";

type Fresh = { blob: Blob; url: string }; // 選んだだけで、まだ送っていない写真

export default function ProfileForm({ userId, nickname, avatar, emailNotify }: { userId: string; nickname: string; avatar: string | null; emailNotify: boolean }) {
  const t = useT();
  const safely = useSafely();
  const [path, setPath] = useState(avatar); // 保存する写真の場所。null なら写真なし
  const [fresh, setFresh] = useState<Fresh | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [name, setName] = useState(nickname);
  const fileInput = useRef<HTMLInputElement>(null);

  // 使い終わったプレビューを、ブラウザのメモリから消す
  useEffect(() => {
    if (fresh) return () => URL.revokeObjectURL(fresh.url);
  }, [fresh]);

  // 写真は「保存する」を押した時に初めて送る。選んだだけでやめた時に、いらないファイルを残さないため
  const [state, action, pending] = useActionState<ProfileState, FormData>(
    (prev, form) =>
      safely(async () => {
        if (!fresh) return saveProfile(prev, form);
        const bucket = createClient().storage.from(PHOTO_BUCKET);
        const uploaded = `${userId}/${crypto.randomUUID()}.jpg`;
        const { error } = await bucket.upload(uploaded, fresh.blob, { contentType: "image/jpeg" });
        if (error) return { error: t.profile.errPhoto };
        form.set("avatar", uploaded);
        const result = await saveProfile(prev, form); // うまくいくとマイページへ移るので、ここから先は失敗の時だけ
        if (result?.error) void bucket.remove([uploaded]);
        return result;
      }),
    {},
  );

  async function choose(file: File | undefined) {
    if (!file) return;
    setPhotoError(null);
    try {
      const blob = await squareImage(file);
      setFresh({ blob, url: URL.createObjectURL(blob) });
    } catch (e) {
      console.error("avatar", e);
      setPhotoError(t.profile.errPhotoRead);
    }
  }

  return (
    <form action={action} onReset={(e) => keepOnError(e, state.error)} className="mt-6 space-y-6">
      <div>
        <p className={label}>{t.profile.avatar}</p>
        <input type="hidden" name="avatar" value={path ?? ""} />
        <div className="mt-2 flex items-center gap-4">
          <Avatar userId={userId} name={name.trim() || "?"} photo={path} preview={fresh?.url} className="h-20 w-20 text-3xl" />
          <div className="flex flex-wrap gap-2">
            {!isDemo && (
              <button type="button" onClick={() => fileInput.current?.click()} className={small}>
                {t.profile.choosePhoto}
              </button>
            )}
            {(path || fresh) && (
              <button
                type="button"
                onClick={() => {
                  setFresh(null);
                  setPath(null);
                }}
                className={small}
              >
                {t.profile.removePhoto}
              </button>
            )}
          </div>
        </div>
        {isDemo ? (
          // デモ版ではファイルを送れないので、見本の写真から選ぶ
          <div className="mt-3 flex flex-wrap gap-2">
            {DEMO_PHOTOS.map((p, i) => (
              <button
                key={p}
                type="button"
                onClick={() => setPath(p)}
                aria-pressed={path === p}
                aria-label={t.photos.alt(i + 1)}
                className={`h-11 w-11 overflow-hidden rounded-full ${path === p ? "ring-2 ring-brand-700 ring-offset-2 ring-offset-background dark:ring-brand-400" : ""}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- 画像変換の無料枠を使わないよう、そのまま表示 */}
                <img src={photoUrl(p)} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        ) : (
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              void choose(e.target.files?.[0]);
              e.target.value = ""; // 同じ写真をもう一度選べるように
            }}
          />
        )}
        <p className={hint}>{isDemo ? t.profile.avatarDemo : t.profile.avatarHint}</p>
        {photoError && (
          <p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-400">
            {photoError}
          </p>
        )}
      </div>

      <label className={label}>
        {t.profile.nickname}
        <input
          name="nickname"
          required
          maxLength={20}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t.profile.nicknamePh}
          autoComplete="nickname"
          className={field}
        />
        <span className={hint}>{t.profile.nicknameHint}</span>
      </label>

      {/* お知らせメール：新しいチャットやコメントが来たら、大学のメールに届く（デモ版のゲストにはメールがないので出さない） */}
      {!isDemo && (
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            name="email_notify"
            defaultChecked={emailNotify}
            className="mt-0.5 h-5 w-5 shrink-0 accent-brand-700 dark:accent-brand-400"
          />
          <span className="text-sm font-semibold">
            {t.profile.emailNotify}
            <span className={hint}>{t.profile.emailNotifyHint}</span>
            <span className={hint}>{t.profile.emailSpam}</span>
          </span>
        </label>
      )}

      {state.error && (
        <p role="alert" className="rounded-lg bg-red-100 px-4 py-2.5 text-sm text-red-900 dark:bg-red-900/40 dark:text-red-100">
          {state.error}
        </p>
      )}

      <button
        disabled={pending}
        className="h-12 w-full rounded-lg bg-brand-700 text-base font-bold text-white disabled:opacity-60 dark:bg-brand-500 dark:text-zinc-950"
      >
        {pending ? t.profile.saving : t.profile.save}
      </button>
    </form>
  );
}
