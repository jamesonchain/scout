import "server-only";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { businesses, deals, leads, mockups, pipelineStages, proposals } from "@/db/schema";

export type PipelineDeal = {
  id: string;
  stageId: string;
  leadId: string;
  title: string;
  domain: string | null;
  opportunityScore: number | null;
  valueCents: number;
  currency: string;
  position: number;
  nextStep: string | null;
  nextStepAt: Date | null;
  lostReason: string | null;
  proposalId: string | null;
  proposalStatus: string | null;
  /** Whether the lead has a mockup yet, and whether it was shared. The card promotes it from Replied on. */
  mockup: "none" | "draft" | "shared";
};

export type PipelineStageView = {
  id: string;
  key: string;
  name: string;
  kind: "open" | "won" | "lost";
};

/** The workspace's stages in order and every deal on the board. */
export async function getPipeline(workspaceId: string) {
  const [stages, rows] = await Promise.all([
    db
      .select({ id: pipelineStages.id, key: pipelineStages.key, name: pipelineStages.name, kind: pipelineStages.kind })
      .from(pipelineStages)
      .where(eq(pipelineStages.workspaceId, workspaceId))
      .orderBy(asc(pipelineStages.position)),
    db
      .select({
        id: deals.id,
        stageId: deals.stageId,
        leadId: deals.leadId,
        title: deals.title,
        domain: businesses.domain,
        opportunityScore: leads.opportunityScore,
        valueCents: deals.valueCents,
        currency: deals.currency,
        position: deals.position,
        nextStep: deals.nextStep,
        nextStepAt: deals.nextStepAt,
        lostReason: deals.lostReason,
      })
      .from(deals)
      .innerJoin(leads, eq(leads.id, deals.leadId))
      .innerJoin(businesses, eq(businesses.id, leads.businessId))
      .where(eq(deals.workspaceId, workspaceId))
      .orderBy(asc(deals.position)),
  ]);

  const statuses = new Map<string, { id: string; status: string }>();
  const mockupsByLead = new Map<string, { sharedAt: Date | null }>();
  if (rows.length > 0) {
    const [latest, made] = await Promise.all([
      db
        .select({ id: proposals.id, dealId: proposals.dealId, status: proposals.status })
        .from(proposals)
        .where(and(eq(proposals.workspaceId, workspaceId), inArray(proposals.dealId, rows.map((r) => r.id))))
        .orderBy(desc(proposals.createdAt)),
      db
        .select({ leadId: mockups.leadId, sharedAt: mockups.sharedAt })
        .from(mockups)
        .where(and(eq(mockups.workspaceId, workspaceId), inArray(mockups.leadId, rows.map((r) => r.leadId)))),
    ]);
    for (const p of latest) if (!statuses.has(p.dealId)) statuses.set(p.dealId, { id: p.id, status: p.status });
    for (const m of made) mockupsByLead.set(m.leadId, { sharedAt: m.sharedAt });
  }

  const dealsView: PipelineDeal[] = rows.map((r) => {
    const made = mockupsByLead.get(r.leadId);
    return {
      ...r,
      proposalId: statuses.get(r.id)?.id ?? null,
      proposalStatus: statuses.get(r.id)?.status ?? null,
      mockup: !made ? "none" : made.sharedAt ? "shared" : "draft",
    };
  });
  return { stages: stages as PipelineStageView[], deals: dealsView };
}

/** The lead's deal, if it is on the pipeline, with its stage. */
export async function getLeadDeal(workspaceId: string, leadId: string) {
  const [row] = await db
    .select({ deal: deals, stage: { id: pipelineStages.id, key: pipelineStages.key, name: pipelineStages.name, kind: pipelineStages.kind } })
    .from(deals)
    .innerJoin(pipelineStages, eq(pipelineStages.id, deals.stageId))
    .where(and(eq(deals.workspaceId, workspaceId), eq(deals.leadId, leadId)))
    .orderBy(desc(deals.createdAt))
    .limit(1);
  return row ?? null;
}

/** A single deal with its lead's business, for the deal sheet and proposals. */
export async function getDeal(workspaceId: string, dealId: string) {
  const [row] = await db
    .select({ deal: deals, business: businesses, stage: pipelineStages })
    .from(deals)
    .innerJoin(leads, eq(leads.id, deals.leadId))
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .innerJoin(pipelineStages, eq(pipelineStages.id, deals.stageId))
    .where(and(eq(deals.workspaceId, workspaceId), eq(deals.id, dealId)))
    .limit(1);
  return row ?? null;
}
