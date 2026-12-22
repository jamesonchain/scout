import {
  integer,
  pgEnum,
  pgTable,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./_columns";
import { workspaces } from "./workspaces";

export const stageKindEnum = pgEnum("stage_kind", ["open", "won", "lost"]);

/** Kanban columns per workspace: New, Contacted, Replied, Meeting, Proposal, Won, Lost. */
export const pipelineStages = pgTable(
  "pipeline_stages",
  {
    id: id("stg"),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    key: text().notNull(),
    name: text().notNull(),
    kind: stageKindEnum().notNull().default("open"),
    position: integer().notNull(),
    ...timestamps,
  },
  (t) => [uniqueIndex("pipeline_stages_workspace_key_idx").on(t.workspaceId, t.key)],
);

export type PipelineStage = typeof pipelineStages.$inferSelect;
