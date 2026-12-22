import { index, integer, jsonb, pgEnum, pgTable, text } from "drizzle-orm/pg-core";
import { createdAt, id } from "./_columns";
import { scans } from "./scans";

export const issueCategoryEnum = pgEnum("issue_category", [
  "speed",
  "mobile",
  "seo",
  "accessibility",
  "security",
  "links",
  "design",
  "conversion",
  "trust",
]);

export const issueSeverityEnum = pgEnum("issue_severity", [
  "critical",
  "high",
  "medium",
  "low",
]);

/** One problem found by a scan, with a plain English fix. */
export const issues = pgTable(
  "issues",
  {
    id: id("iss"),
    scanId: text()
      .notNull()
      .references(() => scans.id, { onDelete: "cascade" }),
    category: issueCategoryEnum().notNull(),
    severity: issueSeverityEnum().notNull(),
    /** Stable machine code, e.g. "no_viewport_meta". */
    code: text().notNull(),
    title: text().notNull(),
    description: text().notNull(),
    fix: text().notNull(),
    evidence: jsonb(),
    sortOrder: integer().notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index("issues_scan_idx").on(t.scanId)],
);

export type Issue = typeof issues.$inferSelect;
export type IssueSeverity = (typeof issueSeverityEnum.enumValues)[number];
export type IssueCategory = (typeof issueCategoryEnum.enumValues)[number];
