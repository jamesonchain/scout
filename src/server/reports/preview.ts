import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { brandKits, businesses, leads, reports, scans } from "@/db/schema";
import { pickHeadingFont } from "@/lib/reports/heading-font";
import { redesignCopySchema, type RedesignCopy } from "@/lib/reports/redesign-copy";
import { resolveReportTheme } from "@/lib/reports/theme";
import type { StepRunner } from "@/server/discovery/pipeline";
import { renderRedesignImage } from "@/server/images/render-redesign";
import { getStorage } from "@/server/storage";
import { writeRedesignCopy } from "./redesign-copy";

async function loadContext(reportId: string) {
  const [row] = await db
    .select({ report: reports, business: businesses, markdownKey: scans.markdownKey })
    .from(reports)
    .innerJoin(leads, eq(leads.id, reports.leadId))
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .innerJoin(scans, eq(scans.id, reports.scanId))
    .where(eq(reports.id, reportId))
    .limit(1);
  if (!row) return null;
  const brand = await db.query.brandKits.findFirst({ where: eq(brandKits.businessId, row.business.id) });
  return { ...row, brand: brand ?? null };
}

/** Marks a report's preview as failed so the UI can offer a retry. */
export async function failReportPreview(reportId: string) {
  await db
    .update(reports)
    .set({ previewStatus: "failed", updatedAt: new Date() })
    .where(and(eq(reports.id, reportId), eq(reports.previewStatus, "pending")));
}

/**
 * Writes the redesign copy (AI) and renders the preview image. Each part is
 * a step, so a retry after the render fails does not pay for copy again.
 */
export async function generateReportPreview(reportId: string, step: StepRunner): Promise<"ready" | "missing"> {
  const context = await step("load", async () => {
    const found = await loadContext(reportId);
    if (!found) return null;
    return {
      workspaceId: found.report.workspaceId,
      existingCopy: found.report.redesignCopy as RedesignCopy | null,
      theme: found.report.theme,
      businessName: found.business.name,
      category: found.business.category,
      city: found.business.city,
      phone: found.business.phone,
      markdownKey: found.markdownKey,
      headingFont: pickHeadingFont(found.brand?.fonts),
    };
  });
  if (!context) return "missing";

  const copy = await step("write-copy", async () => {
    const existing = redesignCopySchema.safeParse(context.existingCopy);
    if (existing.success) return existing.data;

    const stored = context.markdownKey ? await getStorage().get(context.markdownKey) : null;
    const markdown = stored ? new TextDecoder().decode(stored.body) : null;
    const written = await writeRedesignCopy({
      businessName: context.businessName,
      category: context.category,
      city: context.city,
      markdown,
      workspaceId: context.workspaceId,
      reportId,
    });
    await db.update(reports).set({ redesignCopy: written, updatedAt: new Date() }).where(eq(reports.id, reportId));
    return written;
  });

  await step("render-image", async () => {
    const png = await renderRedesignImage({
      businessName: context.businessName,
      copy,
      theme: resolveReportTheme(context.theme),
      phone: context.phone,
      headingFont: context.headingFont,
    });
    // A new key per render, so cached copies of an old image are never served.
    const key = `reports/${reportId}/redesign-${Date.now().toString(36)}.png`;
    await getStorage().put(key, png, "image/png");
    await db
      .update(reports)
      .set({ redesignImageKey: key, previewStatus: "ready", pdfKey: null, updatedAt: new Date() })
      .where(eq(reports.id, reportId));
  });

  return "ready";
}
