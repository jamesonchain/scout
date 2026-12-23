"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { routes } from "@/config/routes";
import { db } from "@/db";
import { reports } from "@/db/schema";
import { env } from "@/env";
import { writeAudit } from "@/server/audit/log";
import { rateLimitError } from "@/server/rate-limit";
import { createReport } from "@/server/reports/create";
import { enqueueReportPreview } from "@/server/reports/enqueue";
import { requireWorkspace } from "@/server/workspaces/current";

export type CreateReportActionResult =
  | { ok: true; url: string; created: boolean }
  | { ok: false; error: string };

const idSchema = z.string().min(1).max(64);

const CREATE_ERRORS = {
  not_found: "This lead no longer exists.",
  locked: "Scan this lead before creating a report.",
  not_scanned: "Wait for the website scan to finish, then create the report.",
} as const;

/** Creates (or returns) the shareable audit report for a lead. */
export async function createReportAction(leadId: string): Promise<CreateReportActionResult> {
  const parsed = idSchema.safeParse(leadId);
  if (!parsed.success) return { ok: false, error: CREATE_ERRORS.not_found };

  const { user, workspace } = await requireWorkspace();
  const slow = await rateLimitError("report", workspace.id);
  if (slow) return { ok: false, error: slow };
  const result = await createReport({ workspaceId: workspace.id, leadId: parsed.data, actorId: user.id });
  if (!result.ok) return { ok: false, error: CREATE_ERRORS[result.reason] };

  if (result.created) await enqueueReportPreview(result.reportId, workspace.id);
  return { ok: true, url: new URL(routes.report(result.slug), env.NEXT_PUBLIC_APP_URL).toString(), created: result.created };
}

/**
 * Makes the redesign preview again. With `rewrite`, the AI writes new copy;
 * otherwise only the image is rendered again (a retry after a failure).
 */
export async function regeneratePreviewAction(
  reportId: string,
  rewrite: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = idSchema.safeParse(reportId);
  if (!parsed.success) return { ok: false, error: "This report no longer exists." };

  const { user, workspace } = await requireWorkspace();
  // Each rewrite is an AI call and a new image.
  const slow = await rateLimitError("report", workspace.id);
  if (slow) return { ok: false, error: slow };
  const updated = await db
    .update(reports)
    .set({
      previewStatus: "pending",
      ...(rewrite ? { redesignCopy: null } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(reports.id, parsed.data), eq(reports.workspaceId, workspace.id)))
    .returning({ id: reports.id });
  if (updated.length === 0) return { ok: false, error: "This report no longer exists." };

  await enqueueReportPreview(parsed.data, workspace.id);
  await writeAudit({
    action: rewrite ? "report.preview_rewritten" : "report.preview_retried",
    workspaceId: workspace.id,
    actorId: user.id,
    targetType: "report",
    targetId: parsed.data,
  });
  return { ok: true };
}
