import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import type { MemberRole } from "@/db/schema/members";
import { workspaces } from "@/db/schema/workspaces";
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
