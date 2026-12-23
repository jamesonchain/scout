import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import type { MemberRole } from "@/db/schema/members";
import { reports } from "@/db/schema/reports";
import { workspaces } from "@/db/schema/workspaces";
import { planFeatures } from "@/config/plans";
import { writeAudit } from "@/server/audit/log";

export class SettingsPermissionError extends Error {
  constructor() {
    super("Only workspace owners and admins can change these settings.");
  }
}

export function canManageWorkspace(role: MemberRole): boolean {
  return role === "owner" || role === "admin";
}

/** Renames a workspace. Owners and admins only. */
export async function renameWorkspace(input: {
  workspaceId: string;
  actor: { id: string; role: MemberRole };
  name: string;
}) {
  if (!canManageWorkspace(input.actor.role)) throw new SettingsPermissionError();
  await db.update(workspaces).set({ name: input.name }).where(eq(workspaces.id, input.workspaceId));
  await writeAudit({
    action: "workspace.renamed",
    workspaceId: input.workspaceId,
    actorId: input.actor.id,
    metadata: { name: input.name },
  });
}

/** Updates the report call to action shown to prospects. Owners and admins only. */
export async function updateBranding(input: {
  workspaceId: string;
  actor: { id: string; role: MemberRole };
  ctaName: string | null;
  ctaPhotoUrl: string | null;
  bookingUrl: string | null;
}) {
  if (!canManageWorkspace(input.actor.role)) throw new SettingsPermissionError();
  await db
    .update(workspaces)
    .set({ ctaName: input.ctaName, ctaPhotoUrl: input.ctaPhotoUrl, bookingUrl: input.bookingUrl })
    .where(eq(workspaces.id, input.workspaceId));
  await writeAudit({
    action: "workspace.branding_updated",
    workspaceId: input.workspaceId,
    actorId: input.actor.id,
  });
}

/** Saves what the sender charges and the business address outreach emails carry. Owners and admins only. */
export async function updateOutreachSettings(input: {
  workspaceId: string;
  actor: { id: string; role: MemberRole };
  priceRange: string | null;
  senderAddress: string | null;
}) {
  if (!canManageWorkspace(input.actor.role)) throw new SettingsPermissionError();
  await db
    .update(workspaces)
    .set({ priceRange: input.priceRange, senderAddress: input.senderAddress })
    .where(eq(workspaces.id, input.workspaceId));
  await writeAudit({
    action: "workspace.outreach_updated",
    workspaceId: input.workspaceId,
    actorId: input.actor.id,
  });
}

/** White label needs a plan that includes it. */
export class WhiteLabelPlanError extends Error {
  constructor() {
    super("White label is part of Pro and Agency. Upgrade to turn it on.");
  }
}

/**
 * Saves the agency logo, color and white label switch. Owners and admins
 * only; the switch only turns on with a plan that includes white label.
 * Stored report PDFs are rendered again with the new branding.
 */
export async function updateWhiteLabel(input: {
  workspaceId: string;
  planId: string | null;
  actor: { id: string; role: MemberRole };
  logoUrl: string | null;
  brandColor: string | null;
  whiteLabel: boolean;
}) {
  if (!canManageWorkspace(input.actor.role)) throw new SettingsPermissionError();
  if (input.whiteLabel && !planFeatures(input.planId).whiteLabel) throw new WhiteLabelPlanError();
  await db.transaction(async (tx) => {
    await tx
      .update(workspaces)
      .set({ logoUrl: input.logoUrl, brandColor: input.brandColor, whiteLabel: input.whiteLabel })
      .where(eq(workspaces.id, input.workspaceId));
    await tx.update(reports).set({ pdfKey: null }).where(eq(reports.workspaceId, input.workspaceId));
  });
  await writeAudit({
    action: "workspace.white_label_updated",
    workspaceId: input.workspaceId,
    actorId: input.actor.id,
    metadata: { whiteLabel: input.whiteLabel },
  });
}
