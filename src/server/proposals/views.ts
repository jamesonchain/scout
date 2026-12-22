import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { leadEvents, proposals } from "@/db/schema";

/**
 * Records the first time a prospect opens a sent proposal: the status
 * becomes "viewed" and the lead's timeline shows it. Later views change
 * nothing. Returns true for the first view.
 */
export async function recordProposalView(proposalId: string, now: Date = new Date()): Promise<boolean> {
  const [first] = await db
    .update(proposals)
    .set({ status: "viewed", viewedAt: now })
    .where(and(eq(proposals.id, proposalId), eq(proposals.status, "sent"), isNull(proposals.viewedAt)))
    .returning({ workspaceId: proposals.workspaceId, leadId: proposals.leadId });
  if (!first) return false;

  await db.insert(leadEvents).values({
    workspaceId: first.workspaceId,
    leadId: first.leadId,
    type: "proposal_viewed",
    data: { proposalId },
  });
  return true;
}
