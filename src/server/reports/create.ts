import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { planFeatures } from "@/config/plans";
import { db } from "@/db";
import { brandKits, businesses, leadEvents, leads, reports, scans, users, workspaces } from "@/db/schema";
import { reportSlug } from "@/lib/reports/slug";
import { themeFromBrandKit } from "@/lib/reports/theme";
import { writeAudit } from "@/server/audit/log";

export type CreateReportResult =
  | { ok: true; reportId: string; slug: string; created: boolean }
  | { ok: false; reason: "not_found" | "locked" | "not_scanned" };

/**
 * Creates the public audit report for a lead's latest completed scan, or
 * returns the existing one for that scan. The freelancer's call to action
 * and the plan's watermark are copied in so later settings changes do not
 * alter a link already sent.
 */
export async function createReport(input: {
  workspaceId: string;
  leadId: string;
  actorId: string;
}): Promise<CreateReportResult> {
  const [row] = await db
    .select({ lead: leads, business: businesses, scan: scans, workspace: workspaces })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .innerJoin(workspaces, eq(workspaces.id, leads.workspaceId))
    .leftJoin(scans, eq(scans.id, leads.latestScanId))
    .where(and(eq(leads.id, input.leadId), eq(leads.workspaceId, input.workspaceId)))
    .limit(1);

  if (!row) return { ok: false, reason: "not_found" };
  if (!row.lead.unlockedAt) return { ok: false, reason: "locked" };
  if (!row.scan || row.scan.status !== "completed") return { ok: false, reason: "not_scanned" };

  const existing = await db.query.reports.findFirst({
    where: and(eq(reports.leadId, row.lead.id), eq(reports.scanId, row.scan.id)),
    orderBy: desc(reports.createdAt),
  });
  if (existing) return { ok: true, reportId: existing.id, slug: existing.slug, created: false };

  const [brand, actor] = await Promise.all([
    db.query.brandKits.findFirst({ where: eq(brandKits.businessId, row.business.id) }),
    db.query.users.findFirst({ where: eq(users.id, input.actorId), columns: { name: true, image: true } }),
  ]);
  const features = planFeatures(row.workspace.planId);

  const report = await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(reports)
      .values({
        workspaceId: input.workspaceId,
        leadId: row.lead.id,
        scanId: row.scan!.id,
        createdById: input.actorId,
        slug: reportSlug(row.business.name),
        title: `Website audit for ${row.business.name}`,
        theme: themeFromBrandKit(brand ? { colors: brand.colors, logoUrl: brand.logoUrl, iconUrl: brand.iconUrl } : null),
        ctaName: row.workspace.ctaName ?? actor?.name ?? null,
        ctaPhotoUrl: row.workspace.ctaPhotoUrl ?? actor?.image ?? null,
        ctaBookingUrl: row.workspace.bookingUrl,
        watermark: features.watermark,
        whiteLabel: features.whiteLabel && row.workspace.whiteLabel,
      })
      .returning({ id: reports.id, slug: reports.slug });

    await tx.insert(leadEvents).values({
      workspaceId: input.workspaceId,
      leadId: row.lead.id,
      actorId: input.actorId,
      type: "report_created",
      data: { reportId: inserted.id },
    });
    await writeAudit(
      {
        action: "report.created",
        workspaceId: input.workspaceId,
        actorId: input.actorId,
        targetType: "report",
        targetId: inserted.id,
      },
      tx,
    );
    return inserted;
  });

  return { ok: true, reportId: report.id, slug: report.slug, created: true };
}
