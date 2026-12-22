"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

// お知らせ一覧を開いたら、全部を既読にする（🔔 の赤い点を消す）。
// 画面の「新しい」の印は、開いたときの状態のまま残す
export default function MarkAllRead({ hasUnread }: { hasUnread: boolean }) {
  useEffect(() => {
    if (!hasUnread) return;
    // .then() をつけないと送られない（Supabase の rpc は、結果を待つときに初めて送る作り）
    void createClient()
      .rpc("mark_all_notifications_read")
      .then(() => window.dispatchEvent(new Event("notifications-read")));
  }, [hasUnread]);
  return null;
}
