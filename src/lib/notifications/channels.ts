import {
  NOTIFICATION_CHANNELS,
  NOTIFICATION_EVENTS,
  type ChannelSettings,
  type NotificationType,
} from "@/config/notifications";

/** A user's saved choices win; anything they never touched uses the event's default. */
export function resolveChannels(type: NotificationType, saved?: Partial<ChannelSettings> | null): ChannelSettings {
  const defaults = NOTIFICATION_EVENTS[type].defaults;
  return {
    inApp: saved?.inApp ?? defaults.inApp,
    push: saved?.push ?? defaults.push,
    email: saved?.email ?? defaults.email,
  };
}

export type Delivery = { userId: string; address: string | null } & ChannelSettings;

/**
 * Decides, for each recipient, which channels this event goes to. Email
 * needs an address; a recipient with every channel off is left out. Each
 * user appears once, however often they are passed in.
 */
export function planDeliveries(
  type: NotificationType,
  recipients: { userId: string; email: string | null }[],
  saved: Map<string, Partial<ChannelSettings>>,
): Delivery[] {
  const seen = new Set<string>();
  const plan: Delivery[] = [];
  for (const recipient of recipients) {
    if (seen.has(recipient.userId)) continue;
    seen.add(recipient.userId);
    const channels = resolveChannels(type, saved.get(recipient.userId));
    if (!recipient.email) channels.email = false;
    if (!NOTIFICATION_CHANNELS.some((channel) => channels[channel])) continue;
    plan.push({ userId: recipient.userId, address: recipient.email, ...channels });
  }
  return plan;
}
