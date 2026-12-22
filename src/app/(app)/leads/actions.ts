"use server";

import { type ActionResult, fail, ok } from "@/lib/action-result";
import { scanRequestSchema } from "@/lib/validation/scan";
import { writeAudit } from "@/server/audit/log";
import { requestLeadScans } from "@/server/scan/request";
import { requireWorkspace } from "@/server/workspaces/current";

/** Scans one lead or a bulk selection, reusing cached scans where possible. */
export async function scanLeadsAction(leadIds: string[]): Promise<ActionResult> {
  const parsed = scanRequestSchema.safeParse(leadIds);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Choose leads to scan.");

  const { user, workspace } = await requireWorkspace();
  const outcomes = await requestLeadScans({ workspaceId: workspace.id, leadIds: parsed.data, actorId: user.id });
  const started = outcomes.filter((o) => o.status !== "skipped");
  if (started.length === 0) {
    return fail(outcomes.some((o) => o.status === "skipped" && o.reason === "no_website")
      ? "These leads have no website to scan."
      : "Those leads no longer exist.");
  }
  await writeAudit({
    action: "scan.requested",
    workspaceId: workspace.id,
    actorId: user.id,
    targetType: "lead",
    targetId: parsed.data.length === 1 ? parsed.data[0] : undefined,
    metadata: { leads: parsed.data.length, queued: outcomes.filter((o) => o.status === "queued").length },
  });
  const cached = started.filter((o) => o.status === "reused").length;
  if (started.length === 1) return ok(cached ? "Loaded a recent scan." : "Scanning the website…");
  return ok(`Scanning ${started.length} websites${cached ? ` (${cached} from recent scans)` : ""}…`);
}
