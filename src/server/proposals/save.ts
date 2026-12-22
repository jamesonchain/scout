import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { leadEvents, proposals } from "@/db/schema";
import type { ProposalUpdate } from "@/lib/proposals/schema";
import { canEditProposal, effectiveStatus } from "@/lib/proposals/status";
import { writeAudit } from "@/server/audit/log";
import { advanceLeadToStage } from "@/server/pipeline/deals";

const DAY_MS = 24 * 60 * 60 * 1000;

type Failure = { ok: false; reason: "not_found" | "locked" | "no_price" };

/**
 * Saves the builder. A sent proposal can still be corrected; changing how
 * long it stays open moves its expiry from the day it was sent.
 */
export async function saveProposal(
  workspaceId: string,
  proposalId: string,
  update: ProposalUpdate,
  now: Date = new Date(),
): Promise<{ ok: true } | Failure> {
  const current = await db.query.proposals.findFirst({
    where: and(eq(proposals.id, proposalId), eq(proposals.workspaceId, workspaceId)),
  });
  if (!current) return { ok: false, reason: "not_found" };
  if (!canEditProposal(effectiveStatus(current, now))) return { ok: false, reason: "locked" };

  await db
    .update(proposals)
    .set({
      title: update.title,
      summary: update.summary,
      scopeItems: update.scopeItems,
      totalCents: update.totalCents,
      timeline: update.timeline,
      terms: update.terms,
      validDays: update.validDays,
      ...(current.sentAt ? { expiresAt: new Date(current.sentAt.getTime() + update.validDays * DAY_MS) } : {}),
    })
    .where(eq(proposals.id, current.id));
  return { ok: true };
}

/**
 * Marks a proposal sent so its link works, starts its validity window and
 * moves the deal to Proposal. Sending again keeps the original dates.
 */
export async function sendProposal(
  workspaceId: string,
  proposalId: string,
  actorId: string,
  now: Date = new Date(),
): Promise<{ ok: true; slug: string } | Failure> {
  const current = await db.query.proposals.findFirst({
    where: and(eq(proposals.id, proposalId), eq(proposals.workspaceId, workspaceId)),
  });
  if (!current) return { ok: false, reason: "not_found" };
  const status = effectiveStatus(current, now);
  if (status === "sent" || status === "viewed") return { ok: true, slug: current.slug };
  if (status !== "draft") return { ok: false, reason: "locked" };
  if (current.totalCents <= 0) return { ok: false, reason: "no_price" };

  await db.transaction(async (tx) => {
    await tx
      .update(proposals)
      .set({ status: "sent", sentAt: now, expiresAt: new Date(now.getTime() + current.validDays * DAY_MS) })
      .where(eq(proposals.id, current.id));
    await tx.insert(leadEvents).values({
      workspaceId,
      leadId: current.leadId,
      actorId,
      type: "proposal_sent",
      data: { proposalId: current.id, totalCents: current.totalCents },
    });
    await writeAudit(
      { action: "proposal.sent", workspaceId, actorId, targetType: "proposal", targetId: current.id },
      tx,
    );
  });
  await advanceLeadToStage({ workspaceId, leadId: current.leadId, stageKey: "proposal", actorId });
  return { ok: true, slug: current.slug };
}
