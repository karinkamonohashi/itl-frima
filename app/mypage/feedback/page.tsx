import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ListSkeleton } from "@/components/Skeleton";
import { getT } from "@/lib/i18n-server";
import FeedbackForm from "./FeedbackForm";

// ログインしている人だけ送れる（Cookie を読むので Suspense で囲む）
async function Gate() {
  if (!isSupabaseConfigured) redirect("/mypage");
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/mypage");
  return <FeedbackForm />;
}

export default async function FeedbackPage() {
  const t = await getT();
  return (
    <main className="mx-auto w-full pb-8 md:max-w-xl">
      <p className="mt-1 text-sm">
        <Link href="/mypage" className="inline-flex h-11 items-center text-zinc-600 dark:text-zinc-400">
          ‹ {t.mypage.title}
        </Link>
      </p>
      <h1 className="mt-2 text-[17px] font-bold md:text-2xl">{t.feedback.title}</h1>
      <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">{t.feedback.lead}</p>
      <Suspense fallback={<ListSkeleton rows={1} />}>
        <Gate />
      </Suspense>
    </main>
  );
}
