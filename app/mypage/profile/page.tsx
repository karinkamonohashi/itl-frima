import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ListSkeleton } from "@/components/Skeleton";
import { getT } from "@/lib/i18n-server";
import ProfileForm from "./ProfileForm";

// 今のプロフィールを読んで、フォームに入れておく（Cookie を読むので Suspense で囲む）
async function Current() {
  if (!isSupabaseConfigured) redirect("/mypage");
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub as string | undefined;
  if (!uid) redirect("/mypage");

  const { data: p } = await supabase.from("profiles").select("nickname, avatar, email_notify").eq("id", uid).maybeSingle();
  // 一度開いた画面は裏に残り、欄には最初に開いたときの値が入ったままになる。
  // 保存されている内容が変わっていたら、key でフォームを作り直して、新しい値を入れる
  return <ProfileForm key={JSON.stringify(p)} userId={uid} nickname={p?.nickname ?? ""} avatar={p?.avatar ?? null} emailNotify={p?.email_notify ?? true} />;
}

export default async function ProfilePage() {
  const t = await getT();
  return (
    <main className="mx-auto w-full pb-8 md:max-w-xl">
      <p className="mt-4 text-sm">
        <Link href="/mypage" className="text-zinc-500">
          ‹ {t.mypage.title}
        </Link>
      </p>
      <h1 className="mt-2 text-[17px] font-bold md:text-2xl">{t.profile.title}</h1>
      <Suspense fallback={<ListSkeleton rows={1} />}>
        <Current />
      </Suspense>
    </main>
  );
}
