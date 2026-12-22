import { customType, integer, pgTable, text } from "drizzle-orm/pg-core";
import { createdAt } from "./_columns";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

/**
 * File storage fallback used when Cloudflare R2 is not configured, so
 * screenshots and page copies work in development without R2 keys.
 * Production uses R2; this table stays empty there.
 */
export const storedFiles = pgTable("stored_files", {
  key: text().primaryKey(),
  contentType: text().notNull(),
  size: integer().notNull(),
  data: bytea().notNull(),
  createdAt: createdAt(),
});

export type StoredFile = typeof storedFiles.$inferSelect;
