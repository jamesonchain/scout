import { boolean, pgTable, primaryKey, text } from "drizzle-orm/pg-core";
import type { NotificationType } from "@/config/notifications";
import { timestamps } from "./_columns";
import { users } from "./users";

/** A user's channel choices for one notification type. Missing rows use the defaults. */
export const notificationPreferences = pgTable(
  "notification_preferences",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text().$type<NotificationType>().notNull(),
    inApp: boolean().notNull(),
    push: boolean().notNull(),
    email: boolean().notNull(),
    ...timestamps,
  },
  (t) => [primaryKey({ columns: [t.userId, t.type] })],
);

export type NotificationPreference = typeof notificationPreferences.$inferSelect;
