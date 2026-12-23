import "server-only";
import * as Sentry from "@sentry/nextjs";
import { and, eq, gt, inArray, isNull, or } from "drizzle-orm";
import { routes } from "@/config/routes";
import { db } from "@/db";
import { businesses, deals, leadEvents, leads, pipelineStages, proposals, workspaces } from "@/db/schema";
import { env } from "@/env";
import { formatMoney } from "@/lib/format";
import { proposalAcceptedEmail } from "@/lib/email/templates/proposal-accepted";
import { proposalAcceptedMessage } from "@/lib/notifications/messages";
import { effectiveStatus } from "@/lib/proposals/status";
import { writeAudit } from "@/server/audit/log";
import { notify } from "@/server/notifications/notify";
import { moveDeal, topPosition } from "@/server/pipeline/deals";

export type AcceptResult =
  | { ok: true; alreadyAccepted: boolean }
  | { ok: false; reason: "not_found" | "expired" | "closed" };

/**
 * Accepts a proposal for the prospect: records who accepted, sets the
 * deal's value to the proposal total and marks it won, which is the
 * revenue the overview reports. The status change is claimed atomically,
 * so a double submit accepts once.
 */
export async function acceptProposal(
  slug: string,
  signer: { name: string; email: string },
  now: Date = new Date(),
): Promise<AcceptResult> {
  const [claimed] = await db
    .update(proposals)
    .set({ status: "accepted", acceptedAt: now, acceptedByName: signer.name, acceptedByEmail: signer.email })
    .where(
      and(
        eq(proposals.slug, slug),
        inArray(proposals.status, ["sent", "viewed"]),
        or(isNull(proposals.expiresAt), gt(proposals.expiresAt, now)),
      ),
    )
    .returning();

  if (!claimed) {
    const current = await db.query.proposals.findFirst({ where: eq(proposals.slug, slug) });
    if (!current || current.status === "draft") return { ok: false, reason: "not_found" };
    if (current.status === "accepted") return { ok: true, alreadyAccepted: true };
    return { ok: false, reason: effectiveStatus(current, now) === "expired" ? "expired" : "closed" };
  }

  const [won] = await db
    .select({ id: pipelineStages.id })
    .from(pipelineStages)
    .where(and(eq(pipelineStages.workspaceId, claimed.workspaceId), eq(pipelineStages.kind, "won")))
    .limit(1);

  await db.update(deals).set({ valueCents: claimed.totalCents, currency: claimed.currency }).where(eq(deals.id, claimed.dealId));
  await db.insert(leadEvents).values({
    workspaceId: claimed.workspaceId,
    leadId: claimed.leadId,
    type: "proposal_accepted",
    data: { proposalId: claimed.id, totalCents: claimed.totalCents, acceptedBy: signer.name },
  });
  if (won) {
    await moveDeal({
      workspaceId: claimed.workspaceId,
      dealId: claimed.dealId,
      stageId: won.id,
      position: await topPosition(db, won.id),
      actorId: null,
      now,
    });
  }
  await writeAudit({
    action: "proposal.accepted",
    workspaceId: claimed.workspaceId,
    actorType: "system",
    targetType: "proposal",
    targetId: claimed.id,
    metadata: { totalCents: claimed.totalCents },
  });

  await notifyOwner(claimed, signer).catch((error) =>
    Sentry.captureException(error, { tags: { area: "proposal_accept", proposalId: claimed.id } }),
  );
  return { ok: true, alreadyAccepted: false };
}

async function notifyOwner(
  proposal: typeof proposals.$inferSelect,
  signer: { name: string; email: string },
): Promise<void> {
  const [row] = await db
    .select({ business: businesses.name, workspaceOwner: workspaces.ownerId })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .innerJoin(workspaces, eq(workspaces.id, leads.workspaceId))
    .where(eq(leads.id, proposal.leadId))
    .limit(1);
  if (!row) return;
  const total = formatMoney(proposal.totalCents, proposal.currency);

  // The person who wrote the proposal hears; else the workspace owner.
  await notify({
    type: "proposal_accepted",
    workspaceId: proposal.workspaceId,
    userIds: [proposal.createdById ?? row.workspaceOwner],
    ...proposalAcceptedMessage({ proposalId: proposal.id, businessName: row.business, total, signerName: signer.name }),
    data: { proposalId: proposal.id, leadId: proposal.leadId },
    email: {
      build: () =>
        proposalAcceptedEmail({
          businessName: row.business,
          proposalTitle: proposal.title,
          total,
          acceptedByName: signer.name,
          acceptedByEmail: signer.email,
          leadUrl: new URL(routes.lead(proposal.leadId), env.NEXT_PUBLIC_APP_URL).toString(),
        }),
      idempotencyKey: `proposal-accepted:${proposal.id}`,
      replyTo: signer.email,
    },
  });
}
