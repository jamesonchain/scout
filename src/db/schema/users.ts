import { boolean, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";

/**
 * Users. Core columns match Better Auth's user model so the auth adapter
 * can read and write this table directly.
 */
export const users = pgTable("users", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean().notNull().default(false),
  image: text(),
  /** Workspace the user last worked in; used to pick the default on sign in. */
  lastWorkspaceId: text(),
  onboardingCompletedAt: timestamp({ withTimezone: true }),
  /** Set when the first-search tour is skipped or completed for this user. */
  firstRunTourCompletedAt: timestamp({ withTimezone: true }),
  ...timestamps,
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
