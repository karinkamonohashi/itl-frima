import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ListSkeleton } from "@/components/Skeleton";
import { getT } from "@/lib/i18n-server";
import DeleteForm from "./DeleteForm";

// 取引中のものがあるかを見て、あれば退会ボタンの代わりに案内を出す（Cookie を読むので Suspense で囲む）
async function Body() {
  if (!isSupabaseConfigured) redirect("/mypage");
  const t = await getT();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub as string | undefined;
  if (!uid) redirect("/login");
  const { count } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .or(`buyer_id.eq.${uid},seller_id.eq.${uid}`)
    .in("status", ["requested", "accepted"]);

  if (count) {
    return (
      <div className="mt-6 rounded-xl bg-zinc-100 p-4 text-sm dark:bg-zinc-900">
        <p className="font-bold">{t.deleteAccount.ongoingTitle(count)}</p>
        <p className="mt-1 text-zinc-600 dark:text-zinc-400">{t.deleteAccount.ongoingBody}</p>
        <Link href="/trades" className="mt-3 inline-block font-bold text-brand-700 underline dark:text-brand-400">
          {t.deleteAccount.toTrades}
        </Link>
      </div>
    );
  }
  return <DeleteForm />;
}

export default async function DeletePage() {
  const t = await getT();
  const d = t.deleteAccount;
  return (
    <main className="mx-auto w-full pb-8 md:max-w-xl">
      <p className="mt-1 text-sm">
        <Link href="/mypage" className="inline-flex h-11 items-center text-zinc-600 dark:text-zinc-400">
          ‹ {t.mypage.title}
        </Link>
      </p>
      <h1 className="mt-2 text-[17px] font-bold md:text-2xl">{d.title}</h1>
      <p className="mt-3 text-sm leading-relaxed">{d.lead}</p>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
        {d.items.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">{d.note}</p>
      <Suspense fallback={<ListSkeleton rows={1} />}>
        <Body />
      </Suspense>
    </main>
  );
}
