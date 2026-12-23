import type { ChannelSettings, NotificationType } from "@/config/notifications";
import { routes } from "@/config/routes";
import type { EmailContent } from "@/lib/email/layout";
import { notificationEmail } from "@/lib/email/templates/notification";
import { planDeliveries, type Delivery } from "@/lib/notifications/channels";
import { buildPushPayload, type PushPayload } from "@/lib/notifications/push-payload";

export type NotifyInput = {
  type: NotificationType;
  workspaceId: string;
  /** Everyone who should hear about it; preferences decide how. */
  userIds: string[];
  title: string;
  body?: string | null;
  /** In-app path, e.g. routes.lead(id). */
  href?: string | null;
  data?: Record<string, unknown>;
  /** The same key never notifies the same user twice, on any channel. */
  dedupeKey?: string;
  /** Push tag; defaults to the event type. */
  pushTag?: string;
  email?: {
    /** A purpose-made email; without it the generic notification email is used. */
    build?: (recipient: { userId: string; address: string }) => EmailContent;
    /** Combined with the user id, so each recipient gets one send. */
    idempotencyKey?: string;
    replyTo?: string;
  };
};

export type NotificationRow = {
  workspaceId: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string | null;
  href: string | null;
  data: Record<string, unknown> | null;
  dedupeKey: string | null;
  showInApp: boolean;
};

export type NotifyDeps = {
  appUrl: string;
  loadRecipients: (userIds: string[]) => Promise<{ userId: string; email: string | null }[]>;
  loadPreferences: (userIds: string[], type: NotificationType) => Promise<Map<string, Partial<ChannelSettings>>>;
  /** Inserts the rows, skipping dedupe conflicts; returns the user ids actually recorded. */
  record: (rows: NotificationRow[]) => Promise<Set<string>>;
  push: (userId: string, payload: PushPayload) => Promise<unknown>;
  email: (input: {
    to: string;
    content: EmailContent;
    tag: string;
    workspaceId: string;
    idempotencyKey?: string;
    replyTo?: string;
  }) => Promise<unknown>;
  onError: (error: unknown, context: { channel: "push" | "email"; userId: string }) => void;
};

/**
 * Delivers one event to its recipients on the channels each of them chose.
 * Every delivery is recorded as a notification row (hidden from the bell
 * when in-app is off), which is also what makes dedupe keys work. Push and
 * email failures are reported and never stop the other recipients.
 */
export async function deliverNotification(input: NotifyInput, deps: NotifyDeps): Promise<Delivery[]> {
  const userIds = [...new Set(input.userIds)];
  if (userIds.length === 0) return [];
  const [recipients, saved] = await Promise.all([
    deps.loadRecipients(userIds),
    deps.loadPreferences(userIds, input.type),
  ]);
  const plan = planDeliveries(input.type, recipients, saved);
  if (plan.length === 0) return [];

  const recorded = await deps.record(
    plan.map((delivery) => ({
      workspaceId: input.workspaceId,
      userId: delivery.userId,
      type: input.type,
      title: input.title,
      body: input.body ?? null,
      href: input.href ?? null,
      data: input.data ?? null,
      dedupeKey: input.dedupeKey ?? null,
      showInApp: delivery.inApp,
    })),
  );
  const fresh = plan.filter((delivery) => recorded.has(delivery.userId));

  const payload = buildPushPayload({
    type: input.type,
    title: input.title,
    body: input.body,
    href: input.href,
    tag: input.pushTag,
  });
  const link = new URL(input.href?.startsWith("/") ? input.href : routes.overview, deps.appUrl).toString();
  const settingsUrl = new URL(routes.settingsNotifications, deps.appUrl).toString();

  await Promise.all(
    fresh.flatMap((delivery) => {
      const jobs: Promise<unknown>[] = [];
      if (delivery.push) {
        jobs.push(
          deps.push(delivery.userId, payload).catch((error) => deps.onError(error, { channel: "push", userId: delivery.userId })),
        );
      }
      if (delivery.email && delivery.address) {
        const address = delivery.address;
        jobs.push(
          Promise.resolve()
            .then(() =>
              deps.email({
                to: address,
                tag: input.type,
                workspaceId: input.workspaceId,
                content:
                  input.email?.build?.({ userId: delivery.userId, address }) ??
                  notificationEmail({ title: input.title, body: input.body, url: link, settingsUrl }),
                idempotencyKey: input.email?.idempotencyKey
                  ? `${input.email.idempotencyKey}:${delivery.userId}`
                  : input.dedupeKey
                    ? `notify:${input.dedupeKey}:${delivery.userId}`
                    : undefined,
                replyTo: input.email?.replyTo,
              }),
            )
            .catch((error) => deps.onError(error, { channel: "email", userId: delivery.userId })),
        );
      }
      return jobs;
    }),
  );
  return fresh;
}
