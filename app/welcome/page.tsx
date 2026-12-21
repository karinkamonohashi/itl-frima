import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ListSkeleton } from "@/components/Skeleton";
import Welcome from "./Welcome";

// 初めての人向けの案内。ログインしていないときはログインへ（Cookie を読むので Suspense で囲む）
async function Gate() {
  if (!isSupabaseConfigured) redirect("/");
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub as string | undefined;
  if (!uid) redirect("/login");
  const email = (data?.claims?.email as string | undefined) ?? "";
  const { data: p } = await supabase.from("profiles").select("nickname").eq("id", uid).maybeSingle();
  return <Welcome email={email} nickname={p?.nickname ?? ""} />;
}

export default function WelcomePage() {
  return (
    <main className="mx-auto w-full pb-10 md:max-w-xl">
      <Suspense fallback={<ListSkeleton rows={2} />}>
        <Gate />
      </Suspense>
    </main>
  );
}
