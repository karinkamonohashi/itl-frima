import { Suspense } from "react";
import { ListSkeleton } from "@/components/Skeleton";
import LoginPrompt from "@/components/LoginPrompt";
import { getCurrentUserId } from "@/lib/listings";
import { listNotifications } from "@/lib/notifications";
import { getLang, getT } from "@/lib/i18n-server";
import MarkAllRead from "./MarkAllRead";
import NotificationList from "./NotificationList";

async function List() {
  const [userId, t, lang] = await Promise.all([getCurrentUserId(), getT(), getLang()]);
  if (!userId) return <LoginPrompt />;
  const items = await listNotifications();
  if (!items.length) return <p className="mt-6 text-sm text-zinc-500">{t.notifications.empty}</p>;
  return (
    <>
      <MarkAllRead hasUnread={items.some((n) => !n.read_at)} />
      <NotificationList items={items} t={t} lang={lang} />
    </>
  );
}

export default async function NotificationsPage() {
  const t = await getT();
  return (
    <main className="mx-auto max-w-2xl py-6">
      <h1 className="text-xl font-bold">{t.notifications.title}</h1>
      <Suspense fallback={<ListSkeleton rows={4} />}>
        <List />
      </Suspense>
    </main>
  );
}
