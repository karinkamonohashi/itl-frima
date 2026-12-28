import Link from "next/link";
import { notificationHref, type Notification } from "@/lib/notifications";
import { timeAgo, type Dict, type Lang } from "@/lib/i18n";

// 1行の文（だれが何をしたか）
function text(t: Dict, n: Notification) {
  const tn = t.notifications;
  const isComment = n.kind === "comment" || n.kind === "reply";
  const who = n.actor?.nickname ? tn.name(n.actor.nickname) : isComment ? tn.someStudent : tn.someone;
  const body = tn.kinds[n.kind](who);
  return n.count > 1 ? body + tn.times(n.count) : body;
}

// お知らせの一覧。読んでいないものは、赤い点・太字・うすい色の背景
export default function NotificationList({ items, t, lang }: { items: Notification[]; t: Dict; lang: Lang }) {
  return (
    <ul className="mt-4 divide-y divide-zinc-100 overflow-hidden rounded-2xl bg-surface ring-1 ring-zinc-200 dark:divide-zinc-800 dark:ring-zinc-800">
      {items.map((n) => {
        const unread = !n.read_at;
        return (
          <li key={n.id}>
            <Link href={notificationHref(n)} className={`flex gap-3 px-4 py-3.5 transition-colors hover:bg-zinc-50 active:bg-zinc-100 dark:hover:bg-zinc-900 dark:active:bg-zinc-800 ${unread ? "bg-brand-50/60 dark:bg-zinc-900/70" : ""}`}>
              {/* 読んでいないものには点をつける */}
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${unread ? "bg-rose-500" : "bg-transparent"}`} aria-hidden />
              <span className="min-w-0 flex-1">
                <span className={`block text-sm leading-snug ${unread ? "font-bold" : ""}`}>{text(t, n)}</span>
                <span className="mt-1 flex gap-2 text-xs text-zinc-500">
                  <span className="min-w-0 truncate">{n.listing?.title}</span>
                  <span className="ml-auto shrink-0">{timeAgo(n.created_at, lang)}</span>
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
