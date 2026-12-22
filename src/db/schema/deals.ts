import {
  doublePrecision,
  index,
  integer,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./_columns";
import { leads } from "./leads";
import { pipelineStages } from "./pipeline-stages";
import { users } from "./users";
import { workspaces } from "./workspaces";

/** A potential project with a lead, placed in a pipeline stage. */
export const deals = pgTable(
  "deals",
  {
    id: id("deal"),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    leadId: text()
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    stageId: text()
      .notNull()
      .references(() => pipelineStages.id, { onDelete: "restrict" }),
    ownerId: text().references(() => users.id, { onDelete: "set null" }),
    title: text().notNull(),
    valueCents: integer().notNull().default(0),
    currency: text().notNull().default("usd"),
    /** Fractional position within the stage for cheap drag and drop reordering. */
    position: doublePrecision().notNull().default(0),
    nextStep: text(),
    nextStepAt: timestamp({ withTimezone: true }),
    reminderSentAt: timestamp({ withTimezone: true }),
    wonAt: timestamp({ withTimezone: true }),
    lostAt: timestamp({ withTimezone: true }),
    lostReason: text(),
    ...timestamps,
  },
  (t) => [
    index("deals_workspace_stage_idx").on(t.workspaceId, t.stageId, t.position),
    index("deals_lead_idx").on(t.leadId),
    index("deals_next_step_idx").on(t.nextStepAt),
  ],
);

export type Deal = typeof deals.$inferSelect;
