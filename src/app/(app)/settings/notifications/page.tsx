import type { Metadata } from "next";
import { InstallApp } from "@/components/settings/install-app";
import { NotificationPreferences } from "@/components/settings/notification-preferences";
import { PushSettings } from "@/components/settings/push-settings";
import { env } from "@/env";
import { requireUser } from "@/server/auth/session";
import { getNotificationPreferences } from "@/server/notifications/preferences";
import { isPushConfigured } from "@/server/notifications/push";
import { countPushSubscriptions } from "@/server/notifications/subscriptions";

export const metadata: Metadata = { title: "Notification settings" };

export default async function NotificationSettingsPage() {
  const user = await requireUser();
  const [preferences, devices] = await Promise.all([
    getNotificationPreferences(user.id),
    countPushSubscriptions(user.id),
  ]);
  const vapidPublicKey = isPushConfigured() ? (env.VAPID_PUBLIC_KEY ?? null) : null;

  return (
    <div className="flex flex-col gap-8">
      <NotificationPreferences initial={preferences} pushReady={devices > 0} />
      <PushSettings vapidPublicKey={vapidPublicKey} devices={devices} />
      <InstallApp />
    </div>
  );
}
