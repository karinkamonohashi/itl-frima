"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { resetGuide } from "@/lib/demo-guide";
import { useT } from "./LangProvider";

// 「最初からやり直す」。自分の見本データを消して、最初の状態を作り直す（supabase/demo/guest.sql の demo_restart）。
// ゲストの記録が消えていたとき（3日たったなど）は、新しいゲストとして入り直す
export default function DemoRestart({ className = "" }: { className?: string }) {
  const router = useRouter();
  const t = useT();
  const [pending, setPending] = useState(false);

  async function restart() {
    if (!confirm(t.demo.restartConfirm)) return;
    setPending(true);
    const supabase = createClient();
    let failed = !!(await supabase.rpc("demo_restart")).error;
    if (failed) {
      await supabase.auth.signOut({ scope: "local" });
      failed = !!(await supabase.auth.signInAnonymously()).error;
    }
    setPending(false);
    resetGuide();
    if (failed) alert(t.demo.enterFailed);
    router.push("/");
    router.refresh();
    window.dispatchEvent(new Event("notifications-read")); // 🔔 の数を取り直す
  }

  return (
    <button type="button" onClick={restart} disabled={pending} className={`text-zinc-600 underline underline-offset-2 disabled:opacity-60 dark:text-zinc-400 ${className}`}>
      {pending ? t.demo.restarting : t.demo.restart}
    </button>
  );
}
