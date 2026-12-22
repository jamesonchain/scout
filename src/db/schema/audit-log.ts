import { index, jsonb, pgEnum, pgTable, text } from "drizzle-orm/pg-core";
import { createdAt, id } from "./_columns";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const actorTypeEnum = pgEnum("actor_type", ["user", "admin", "system", "webhook"]);

/** Security and billing relevant actions, kept for support and compliance. */
export const auditLog = pgTable(
  "audit_log",
  {
    id: id("aud"),
    workspaceId: text().references(() => workspaces.id, { onDelete: "set null" }),
    actorId: text().references(() => users.id, { onDelete: "set null" }),
    actorType: actorTypeEnum().notNull().default("user"),
    action: text().notNull(),
    targetType: text(),
    targetId: text(),
    ip: text(),
    userAgent: text(),
    metadata: jsonb().$type<Record<string, unknown>>(),
    createdAt: createdAt(),
  },
  (t) => [
    index("audit_log_workspace_created_idx").on(t.workspaceId, t.createdAt),
    index("audit_log_action_idx").on(t.action),
  ],
);

export type AuditLogEntry = typeof auditLog.$inferSelect;
