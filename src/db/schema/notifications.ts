import {
  boolean,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { NotificationType } from "@/config/notifications";
import { createdAt, id } from "./_columns";
import { users } from "./users";
import { workspaces } from "./workspaces";

/** One in-app notification for one user. */
export const notifications = pgTable(
  "notifications",
  {
    id: id("ntf"),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text().$type<NotificationType>().notNull(),
    title: text().notNull(),
    body: text(),
    /** In-app path the notification opens, e.g. "/leads/lead_123". */
    href: text(),
    data: jsonb().$type<Record<string, unknown>>(),
    /** Stops the same event notifying the same user twice. */
    dedupeKey: text(),
    /** False when the user turned in-app off for this event: the row only records the delivery. */
    showInApp: boolean().notNull().default(true),
    readAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("notifications_user_created_idx").on(t.userId, t.createdAt),
    uniqueIndex("notifications_user_dedupe_idx").on(t.userId, t.dedupeKey),
  ],
);

export type Notification = typeof notifications.$inferSelect;
