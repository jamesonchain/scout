import { pgTable, text } from "drizzle-orm/pg-core";
import { createdAt } from "./_columns";
import { users } from "./users";

/**
 * One free trial per inbox. Keyed by the normalized email (no +tags, Gmail
 * dots ignored), and kept when the account is deleted, so signing up again
 * with a variant of the same address does not grant a second trial.
 */
export const trialClaims = pgTable("trial_claims", {
  normalizedEmail: text().primaryKey(),
  userId: text().references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});
