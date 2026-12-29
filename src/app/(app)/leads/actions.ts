"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { leadEvents, leads } from "@/db/schema";
import { type ActionResult, fail, ok } from "@/lib/action-result";
import { notEnoughCreditsMessage } from "@/lib/credits";
import { leadNotesSchema, savedViewSchema } from "@/lib/validation/leads";
import { scanRequestSchema } from "@/lib/validation/scan";
import { writeAudit } from "@/server/audit/log";
import {
  countSavedViews,
  createSavedView,
  deleteSavedView,
  MAX_SAVED_VIEWS,
  type SavedLeadsView,
} from "@/server/leads/views";
import { rateLimitError } from "@/server/rate-limit";
import { type LeadScanOutcome, requestLeadScans } from "@/server/scan/request";
import { requireWorkspace } from "@/server/workspaces/current";

/** Scans one lead or a bulk selection, reusing cached scans where possible. */
export async function scanLeadsAction(leadIds: string[]): Promise<ActionResult> {
  const parsed = scanRequestSchema.safeParse(leadIds);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Choose leads to scan.");

  const { user, workspace } = await requireWorkspace();
  // Rescans of unlocked leads cost no credits but do cost API calls, so each lead counts here.
  const slow = await rateLimitError("scan", workspace.id, parsed.data.length);
  if (slow) return fail(slow);
  const result = await requestLeadScans({ workspaceId: workspace.id, leadIds: parsed.data, actorId: user.id });
  if (!result.ok) return fail(notEnoughCreditsMessage(result.needed, result.balance), "no_credits");
  const { outcomes } = result;
  const started = outcomes.filter((o) => o.status !== "skipped");
  if (started.length === 0) {
    return fail(scanSkippedMessage(outcomes));
  }
  await writeAudit({
    action: "scan.requested",
    workspaceId: workspace.id,
    actorId: user.id,
    targetType: "lead",
    targetId: parsed.data.length === 1 ? parsed.data[0] : undefined,
    metadata: {
      leads: parsed.data.length,
      queued: outcomes.filter((o) => o.status === "queued").length,
      creditsSpent: result.charged,
    },
  });
  const cached = started.filter((o) => o.status === "reused").length;
  if (started.length === 1) return ok(cached ? "Loaded a recent scan." : "Scanning the website…");
  return ok(`Scanning ${started.length} websites${cached ? ` (${cached} from recent scans)` : ""}…`);
}

/** Saves the current filters, sorting and columns as a named view for the workspace. */
export async function saveViewAction(
  input: unknown,
): Promise<{ ok: true; view: SavedLeadsView } | { ok: false; error: string }> {
  const parsed = savedViewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the view and try again." };
  const { user, workspace } = await requireWorkspace();
  if ((await countSavedViews(workspace.id)) >= MAX_SAVED_VIEWS) {
    return { ok: false, error: `You can keep up to ${MAX_SAVED_VIEWS} views. Delete one first.` };
  }
  const view = await createSavedView({ workspaceId: workspace.id, userId: user.id, ...parsed.data });
  return { ok: true, view };
}

/** Deletes a saved view. */
export async function deleteViewAction(viewId: string): Promise<ActionResult> {
  if (typeof viewId !== "string" || !viewId.startsWith("view_")) return fail("That view no longer exists.");
  const { workspace } = await requireWorkspace();
  return (await deleteSavedView(workspace.id, viewId)) ? ok() : fail("That view no longer exists.");
}

/** Saves a lead's private notes and adds them to its timeline. */
export async function saveLeadNotesAction(input: { leadId: string; notes: string }): Promise<ActionResult> {
  const parsed = leadNotesSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Could not save the notes.");
  const { user, workspace } = await requireWorkspace();
  const notes = parsed.data.notes.trim();
  const [updated] = await db
    .update(leads)
    .set({ notes: notes || null })
    .where(and(eq(leads.id, parsed.data.leadId), eq(leads.workspaceId, workspace.id)))
    .returning({ id: leads.id });
  if (!updated) return fail("That lead no longer exists.");
  if (notes) {
    await db.insert(leadEvents).values({
      workspaceId: workspace.id,
      leadId: updated.id,
      actorId: user.id,
      type: "note_added",
      data: { length: notes.length },
    });
  }
  return ok("Notes saved.");
}

/** Why nothing was scanned, in the words of the leads it was asked for. */
function scanSkippedMessage(outcomes: LeadScanOutcome[]): string {
  const reasons = new Set(outcomes.flatMap((o) => (o.status === "skipped" ? [o.reason] : [])));
  const one = outcomes.length === 1;
  if (reasons.has("unscannable")) return one ? "Scout can't scan this website: its address isn't a public web domain." : "Scout can't scan these websites: their addresses aren't public web domains.";
  if (reasons.has("no_website")) return one ? "This lead has no website to scan." : "These leads have no website to scan.";
  return one ? "That lead no longer exists." : "Those leads no longer exist.";
}

