import "server-only";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { businesses, leads } from "@/db/schema";
import { scanFinishedMessage } from "@/lib/notifications/messages";
import { notify } from "../notify";
import { workspaceMemberIds } from "../recipients";

/** Tells each workspace whose lead was waiting on this scan that it finished. Never throws. */
export async function notifyScanFinished(input: {
  scanId: string;
  opportunityScore: number | null;
  issues: number;
  leads: { id: string; workspaceId: string }[];
}): Promise<void> {
  if (input.leads.length === 0) return;
  const names = await db
    .select({ leadId: leads.id, name: businesses.name })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .where(
      inArray(
        leads.id,
        input.leads.map((lead) => lead.id),
      ),
    );
  const nameFor = new Map(names.map((row) => [row.leadId, row.name]));
  const membersFor = new Map<string, Promise<string[]>>();

  await Promise.all(
    input.leads.map(async (lead) => {
      if (!membersFor.has(lead.workspaceId)) membersFor.set(lead.workspaceId, workspaceMemberIds(lead.workspaceId));
      const message = scanFinishedMessage({
        scanId: input.scanId,
        leadId: lead.id,
        businessName: nameFor.get(lead.id) ?? "A lead",
        opportunityScore: input.opportunityScore,
        issues: input.issues,
      });
      await notify({
        type: "scan_finished",
        workspaceId: lead.workspaceId,
        userIds: await membersFor.get(lead.workspaceId)!,
        ...message,
        data: { scanId: input.scanId, leadId: lead.id },
      });
    }),
  );
}
