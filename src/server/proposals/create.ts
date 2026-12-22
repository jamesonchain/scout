import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { SERVICE_IDS, type ServiceId } from "@/config/onboarding";
import { planFeatures } from "@/config/plans";
import { db } from "@/db";
import { businesses, deals, leads, proposals, workspaces } from "@/db/schema";
import { DEFAULT_TERMS, DEFAULT_VALID_DAYS, defaultProposalTitle, defaultScope } from "@/lib/proposals/defaults";
import { reportSlug } from "@/lib/reports/slug";
import { sumCents } from "@/lib/money";
import { writeAudit } from "@/server/audit/log";

export type CreateProposalResult =
  | { ok: true; proposalId: string; created: boolean }
  | { ok: false; reason: "not_found" | "plan" };

const asService = (value: string | null): ServiceId | null =>
  SERVICE_IDS.includes(value as ServiceId) ? (value as ServiceId) : null;

/**
 * Starts a proposal for a deal from the workspace's service defaults, or
 * returns the deal's proposal that is still being worked on. Proposals are
 * a Pro and Agency feature.
 */
export async function createProposal(input: {
  workspaceId: string;
  dealId: string;
  actorId: string;
}): Promise<CreateProposalResult> {
  const [row] = await db
    .select({ deal: deals, business: businesses, workspace: workspaces })
    .from(deals)
    .innerJoin(leads, eq(leads.id, deals.leadId))
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .innerJoin(workspaces, eq(workspaces.id, deals.workspaceId))
    .where(and(eq(deals.id, input.dealId), eq(deals.workspaceId, input.workspaceId)))
    .limit(1);
  if (!row) return { ok: false, reason: "not_found" };
  if (!planFeatures(row.workspace.planId).proposals) return { ok: false, reason: "plan" };

  const open = await db.query.proposals.findFirst({
    where: and(eq(proposals.dealId, row.deal.id), inArray(proposals.status, ["draft", "sent", "viewed"])),
    orderBy: desc(proposals.createdAt),
    columns: { id: true },
  });
  if (open) return { ok: true, proposalId: open.id, created: false };

  const service = asService(row.workspace.serviceType);
  const scopeItems = defaultScope(service, row.deal.valueCents);
  const [proposal] = await db
    .insert(proposals)
    .values({
      workspaceId: input.workspaceId,
      dealId: row.deal.id,
      leadId: row.deal.leadId,
      createdById: input.actorId,
      slug: reportSlug(row.business.name),
      title: defaultProposalTitle(row.business.name, service),
      scopeItems,
      totalCents: sumCents(scopeItems),
      currency: row.deal.currency,
      terms: DEFAULT_TERMS,
      validDays: DEFAULT_VALID_DAYS,
    })
    .returning({ id: proposals.id });

  await writeAudit({
    action: "proposal.created",
    workspaceId: input.workspaceId,
    actorId: input.actorId,
    targetType: "proposal",
    targetId: proposal.id,
  });
  return { ok: true, proposalId: proposal.id, created: true };
}
