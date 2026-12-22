import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";

/** Better Auth verification tokens (magic links). */
export const verifications = pgTable(
  "verifications",
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    ...timestamps,
  },
  (t) => [index("verifications_identifier_idx").on(t.identifier)],
);
