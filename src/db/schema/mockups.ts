import { index, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import type { MockupContent, MockupFacts } from "@/lib/mockups/types";
import { id, timestamps } from "./_columns";
import { leads } from "./leads";
import { users } from "./users";
import { workspaces } from "./workspaces";

/** redesign: from the lead's redesign preview. example: an example design for a business with no website. */
export const mockupKindEnum = pgEnum("mockup_kind", ["redesign", "example"]);

/**
 * A quick homepage mockup for one lead, shown to the business once it shows
 * interest, at a public link (/m/[slug]) or as a PDF. One per lead: the
 * user tweaks it rather than making many.
 */
export const mockups = pgTable(
  "mockups",
  {
    id: id("mck"),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    leadId: text()
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    createdById: text().references(() => users.id, { onDelete: "set null" }),
    /** Public and unguessable, like a report's. */
    slug: text().notNull(),
    kind: mockupKindEnum().notNull(),
    content: jsonb().$type<MockupContent>().notNull(),
    /** The listing's details when the mockup was made. */
    facts: jsonb().$type<MockupFacts>().notNull(),
    /** When it was first shared, by link or PDF. */
    sharedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("mockups_lead_idx").on(t.leadId),
    uniqueIndex("mockups_slug_idx").on(t.slug),
    index("mockups_workspace_idx").on(t.workspaceId),
  ],
);

export type Mockup = typeof mockups.$inferSelect;
