import { index, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { id, timestamps } from "./_columns";
import { leads } from "./leads";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const outreachChannelEnum = pgEnum("outreach_channel", [
  "email",
  "whatsapp",
  "sms",
  "phone",
  "instagram",
  "facebook",
  "linkedin",
  "in_person",
  "other",
]);

export const outreachStatusEnum = pgEnum("outreach_status", [
  "sent",
  "replied",
  "no_reply",
  "bounced",
  "not_interested",
  "meeting_booked",
]);

/**
 * What the user did to reach a lead, logged by hand: Scout never sends cold
 * email itself, so this is the user's own record of who they contacted, how,
 * and when to follow up.
 */
export const outreachLog = pgTable(
  "outreach_log",
  {
    id: id("olog"),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    leadId: text()
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    createdById: text().references(() => users.id, { onDelete: "set null" }),
    channel: outreachChannelEnum().notNull(),
    status: outreachStatusEnum().notNull().default("sent"),
    note: text(),
    /** When to follow up; a reminder goes out on the day. */
    followUpAt: timestamp({ withTimezone: true }),
    /** Set once the reminder was sent, so it goes out once. */
    followUpRemindedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("outreach_log_lead_idx").on(t.leadId, t.createdAt),
    index("outreach_log_follow_up_idx").on(t.followUpAt),
  ],
);

export type OutreachLogEntry = typeof outreachLog.$inferSelect;
export type OutreachChannel = (typeof outreachChannelEnum.enumValues)[number];
export type OutreachStatus = (typeof outreachStatusEnum.enumValues)[number];
