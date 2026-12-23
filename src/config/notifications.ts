/** Events Scout tells people about, in the order settings lists them. */
export const NOTIFICATION_TYPES = [
  "scan_finished",
  "report_opened",
  "reply_logged",
  "proposal_accepted",
  "payment_received",
  "credits_low",
  "next_step_due",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const NOTIFICATION_CHANNELS = ["inApp", "push", "email"] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];
export type ChannelSettings = Record<NotificationChannel, boolean>;

export const NOTIFICATION_CHANNEL_LABELS: Record<NotificationChannel, string> = {
  inApp: "In app",
  push: "Push",
  email: "Email",
};

/**
 * What each event means and where it goes until someone changes it. Email
 * defaults on only where Scout already emailed (and for low credits): the
 * rest would be noise in an inbox.
 */
export const NOTIFICATION_EVENTS: Record<NotificationType, { label: string; description: string; defaults: ChannelSettings }> = {
  scan_finished: {
    label: "Scan finished",
    description: "A website scan is done and the lead has its score.",
    defaults: { inApp: true, push: true, email: false },
  },
  report_opened: {
    label: "Report opened",
    description: "A prospect opens an audit report for the first time.",
    defaults: { inApp: true, push: true, email: true },
  },
  reply_logged: {
    label: "Reply logged",
    description: "A teammate moves a deal to Replied.",
    defaults: { inApp: true, push: true, email: false },
  },
  proposal_accepted: {
    label: "Proposal accepted",
    description: "A client accepts a proposal.",
    defaults: { inApp: true, push: true, email: true },
  },
  payment_received: {
    label: "Payment received",
    description: "A purchase or renewal goes through and credits are added.",
    defaults: { inApp: true, push: true, email: false },
  },
  credits_low: {
    label: "Credits low",
    description: "Your workspace is about to run out of lead credits.",
    defaults: { inApp: true, push: true, email: true },
  },
  next_step_due: {
    label: "Next step due",
    description: "A deal's next step is due today or overdue.",
    defaults: { inApp: true, push: true, email: true },
  },
};

/** At or below this many credits, the workspace hears that it is running low. */
export const CREDITS_LOW_THRESHOLD = 3;

/** How many notifications the bell shows. */
export const NOTIFICATION_LIST_LIMIT = 30;

export function isNotificationType(value: string): value is NotificationType {
  return (NOTIFICATION_TYPES as readonly string[]).includes(value);
}
