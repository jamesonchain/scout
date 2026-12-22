import "server-only";
import { and, eq, lt, sql } from "drizzle-orm";
import { after } from "next/server";
import { REPORT_PREVIEW_RESCUE_AFTER_MS } from "@/config/reports";
import { db } from "@/db";
import { reports } from "@/db/schema";
import { runReportPreviewInline } from "./run-inline";

/**
 * Runs a pending preview in the app when the job runner has not finished it
 * in time. The claim bumps updatedAt, so only one caller starts it and the
 * next rescue waits another full window.
 */
export async function rescuePendingPreview(reportId: string): Promise<boolean> {
  const seconds = Math.round(REPORT_PREVIEW_RESCUE_AFTER_MS / 1000);
  const claimed = await db
    .update(reports)
    .set({ updatedAt: new Date() })
    .where(
      and(
        eq(reports.id, reportId),
        eq(reports.previewStatus, "pending"),
        lt(reports.updatedAt, sql`now() - make_interval(secs => ${seconds})`),
      ),
    )
    .returning({ id: reports.id });
  if (claimed.length === 0) return false;
  after(() => runReportPreviewInline(reportId));
  return true;
}
