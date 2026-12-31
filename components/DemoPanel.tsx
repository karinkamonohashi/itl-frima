import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n-server";
import DemoCourses from "./DemoCourses";
import DemoRestart from "./DemoRestart";

// ゲストの取引。入った時に必ず2件できるので、1件もない＝ゲストの記録が片づけられたあと
export async function hasDemoTrades() {
  const supabase = await createClient();
  const { data } = await supabase.from("transactions").select("id").limit(1);
  return !!data?.length;
}

// デモ版のホームの上に出す「ためしてみる」。もらう・ゆずる・探すの3つのコース
export default async function DemoPanel() {
  const t = await getT();
  return (
    <section className="mb-1.5 mt-4 md:max-w-4xl">
      <div className="flex items-center justify-between gap-3">
        <h2 className="shrink-0 text-[15px] font-bold md:text-lg">{t.demo.tryTitle}</h2>
        <p className="mr-auto text-xs text-zinc-600 dark:text-zinc-400">{t.demo.note}</p>
        <DemoRestart className="shrink-0 py-1 text-xs" />
      </div>
      <DemoCourses />
    </section>
  );
}
