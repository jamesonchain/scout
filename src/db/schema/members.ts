import {
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./_columns";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const memberRoleEnum = pgEnum("member_role", ["owner", "admin", "member"]);
export const memberStatusEnum = pgEnum("member_status", ["active", "invited"]);

/**
 * Workspace membership. Pending invites are rows with status "invited",
 * an email, an invite token and no userId until accepted.
 */
export const members = pgTable(
  "members",
  {
    id: id("mem"),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    userId: text().references(() => users.id, { onDelete: "cascade" }),
    email: text().notNull(),
    role: memberRoleEnum().notNull().default("member"),
    status: memberStatusEnum().notNull().default("active"),
    inviteToken: text().unique(),
    invitedById: text().references(() => users.id, { onDelete: "set null" }),
    invitedAt: timestamp({ withTimezone: true }),
    inviteExpiresAt: timestamp({ withTimezone: true }),
    joinedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("members_workspace_user_idx").on(t.workspaceId, t.userId),
    uniqueIndex("members_workspace_email_idx").on(t.workspaceId, t.email),
    index("members_user_idx").on(t.userId),
  ],
);

export type Member = typeof members.$inferSelect;
export type MemberRole = (typeof memberRoleEnum.enumValues)[number];
