import { Suspense } from "react";
import { ListSkeleton } from "@/components/Skeleton";
import LoginPrompt from "@/components/LoginPrompt";
import { getCurrentUserId } from "@/lib/listings";
import { listNotifications } from "@/lib/notifications";
import { getLang, getT } from "@/lib/i18n-server";
import MarkAllRead from "./MarkAllRead";
import NotificationList from "./NotificationList";
import EmptyState from "@/components/EmptyState";

async function List() {
  const [userId, t, lang] = await Promise.all([getCurrentUserId(), getT(), getLang()]);
  if (!userId) return <LoginPrompt />;
  const items = await listNotifications();
  if (!items.length)
    return (
      <EmptyState icon="bell" className="mt-4">
        <p>{t.notifications.empty}</p>
      </EmptyState>
    );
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
    <main className="mx-auto w-full max-w-2xl pb-8">
      <h1 className="mt-4 text-[17px] font-bold md:text-2xl">{t.notifications.title}</h1>
      <Suspense fallback={<ListSkeleton rows={4} />}>
        <List />
      </Suspense>
    </main>
  );
}
