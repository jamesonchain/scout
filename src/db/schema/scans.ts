import { sql } from "drizzle-orm";
import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./_columns";
import { businesses } from "./businesses";
import { jobStatusEnum } from "./searches";

export type CategoryScores = Partial<
  Record<
    | "speed"
    | "mobile"
    | "seo"
    | "accessibility"
    | "security"
    | "links"
    | "design"
    | "conversion"
    | "trust",
    number
  >
>;

/**
 * A website audit for one domain. Cached globally for 14 days (expiresAt)
 * so repeated opens across workspaces reuse the same scan.
 */
export const scans = pgTable(
  "scans",
  {
    id: id("scan"),
    businessId: text()
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    domain: text().notNull(),
    url: text().notNull(),
    status: jobStatusEnum().notNull().default("queued"),
    /** Opportunity Score 0–100: higher means a weaker site, a better lead. */
    opportunityScore: integer(),
    categoryScores: jsonb().$type<CategoryScores>(),
    /** Raw detector output (jQuery version, viewport meta, copyright year…). */
    signals: jsonb(),
    pagespeed: jsonb(),
    screenshotDesktopKey: text(),
    screenshotMobileKey: text(),
    htmlKey: text(),
    markdownKey: text(),
    error: text(),
    startedAt: timestamp({ withTimezone: true }),
    completedAt: timestamp({ withTimezone: true }),
    expiresAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("scans_domain_expires_idx").on(t.domain, t.expiresAt),
    index("scans_business_idx").on(t.businessId),
    // At most one scan in progress per domain, so concurrent requests share it.
    uniqueIndex("scans_domain_active_idx")
      .on(t.domain)
      .where(sql`${t.status} in ('queued', 'running')`),
  ],
);

export type Scan = typeof scans.$inferSelect;
export type ScoreCategory = keyof CategoryScores;
