import { z } from "zod";
import { NOTIFICATION_TYPES } from "@/config/notifications";

export const notificationPreferenceSchema = z.object({
  type: z.enum(NOTIFICATION_TYPES),
  inApp: z.boolean(),
  push: z.boolean(),
  email: z.boolean(),
});

/** What PushSubscription.toJSON() gives in the browser. Push services only use https. */
export const pushSubscriptionSchema = z.object({
  endpoint: z.url({ protocol: /^https$/ }).max(1000),
  keys: z.object({
    p256dh: z.string().min(1).max(200),
    auth: z.string().min(1).max(100),
  }),
});

export const notificationIdSchema = z.string().regex(/^ntf_[A-Za-z0-9_-]{4,64}$/);
