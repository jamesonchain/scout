import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./_columns";
import { leads } from "./leads";
import { scans } from "./scans";
import { users } from "./users";
import { workspaces } from "./workspaces";

export type ReportPreviewStatus = "pending" | "ready" | "failed";

export type ReportTheme = {
  primary: string;
  accent?: string;
  logoUrl?: string;
};

/** Public audit report shared with a prospect at /r/[slug]. */
export const reports = pgTable(
  "reports",
  {
    id: id("rpt"),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    leadId: text()
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    scanId: text()
      .notNull()
      .references(() => scans.id, { onDelete: "restrict" }),
    createdById: text().references(() => users.id, { onDelete: "set null" }),
    slug: text().notNull().unique(),
    title: text().notNull(),
    theme: jsonb().$type<ReportTheme>(),
    /** Redesign preview generation: copy and image are made in the background. */
    previewStatus: text().$type<ReportPreviewStatus>().notNull().default("pending"),
    redesignImageKey: text(),
    /** AI-written hero and services copy used by the redesign preview. */
    redesignCopy: jsonb(),
    pdfKey: text(),
    ctaName: text(),
    ctaPhotoUrl: text(),
    ctaBookingUrl: text(),
    isPublic: boolean().notNull().default(true),
    watermark: boolean().notNull().default(false),
    whiteLabel: boolean().notNull().default(false),
    viewCount: integer().notNull().default(0),
    firstViewedAt: timestamp({ withTimezone: true }),
    lastViewedAt: timestamp({ withTimezone: true }),
    ownerNotifiedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("reports_lead_idx").on(t.leadId)],
);

export type Report = typeof reports.$inferSelect;
