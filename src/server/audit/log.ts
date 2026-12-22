import "server-only";
import * as Sentry from "@sentry/nextjs";
import { db, type Database, type Transaction } from "@/db";
import { auditLog } from "@/db/schema/audit-log";

export type AuditInput = {
  action: string;
  workspaceId?: string | null;
  actorId?: string | null;
  actorType?: "user" | "admin" | "system" | "webhook";
  targetType?: string;
  targetId?: string;
  ip?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown>;
};

/**
 * Writes an audit log entry. Inside a transaction, pass the transaction so
 * the entry commits or rolls back with the change it describes.
 */
export async function writeAudit(input: AuditInput, executor: Database | Transaction = db) {
  try {
    await executor.insert(auditLog).values({
      action: input.action,
      workspaceId: input.workspaceId ?? null,
      actorId: input.actorId ?? null,
      actorType: input.actorType ?? "user",
      targetType: input.targetType,
      targetId: input.targetId,
      ip: input.ip ?? null,
      userAgent: input.userAgent ?? null,
      metadata: input.metadata,
    });
  } catch (error) {
    // Outside a transaction an audit failure must not break the action.
    if (executor !== db) throw error;
    Sentry.captureException(error, { tags: { area: "audit_log" } });
  }
}
