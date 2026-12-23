import "server-only";
import { and, desc, eq, min } from "drizzle-orm";
import type { PipelineStageKey } from "@/config/pipeline";
import { db, type Database, type Transaction } from "@/db";
import { businesses, deals, leadEvents, leads, pipelineStages, type LeadEventType } from "@/db/schema";
import { positionBetween } from "@/lib/pipeline/board";
import { writeAudit } from "@/server/audit/log";
import { notifyReplyLogged } from "@/server/notifications/triggers/reply-logged";

type Stage = typeof pipelineStages.$inferSelect;

async function stageByKey(tx: Database | Transaction, workspaceId: string, key: PipelineStageKey): Promise<Stage | undefined> {
  const [stage] = await tx
    .select()
    .from(pipelineStages)
    .where(and(eq(pipelineStages.workspaceId, workspaceId), eq(pipelineStages.key, key)))
    .limit(1);
  return stage;
}

/** A position above every card already in the stage. */
export async function topPosition(tx: Database | Transaction, stageId: string): Promise<number> {
  const [row] = await tx.select({ first: min(deals.position) }).from(deals).where(eq(deals.stageId, stageId));
  return positionBetween(null, row?.first ?? null);
}

function stageEvent(to: Stage): LeadEventType {
  return to.kind === "won" ? "deal_won" : to.kind === "lost" ? "deal_lost" : "stage_changed";
}

/** wonAt and lostAt follow the stage: set on entering Won or Lost, cleared on leaving. */
function outcomeFields(from: Stage | null, to: Stage, current: { wonAt: Date | null; lostAt: Date | null }, now: Date) {
  return {
    wonAt: to.kind === "won" ? (from?.kind === "won" ? current.wonAt : now) : null,
    lostAt: to.kind === "lost" ? (from?.kind === "lost" ? current.lostAt : now) : null,
  };
}

export type AddToPipelineResult = { ok: true; dealId: string; created: boolean } | { ok: false; reason: "not_found" };

/** Puts a lead on the pipeline in New, or returns its existing deal. */
export async function addLeadToPipeline(input: {
  workspaceId: string;
  leadId: string;
  actorId: string;
}): Promise<AddToPipelineResult> {
  return db.transaction(async (tx) => {
    const [lead] = await tx
      .select({ id: leads.id, name: businesses.name })
      .from(leads)
      .innerJoin(businesses, eq(businesses.id, leads.businessId))
      .where(and(eq(leads.id, input.leadId), eq(leads.workspaceId, input.workspaceId)))
      .limit(1);
    if (!lead) return { ok: false, reason: "not_found" } as const;

    const [existing] = await tx
      .select({ id: deals.id })
      .from(deals)
      .where(and(eq(deals.workspaceId, input.workspaceId), eq(deals.leadId, lead.id)))
      .orderBy(desc(deals.createdAt))
      .limit(1);
    if (existing) return { ok: true, dealId: existing.id, created: false } as const;

    const stage = await stageByKey(tx, input.workspaceId, "new");
    if (!stage) return { ok: false, reason: "not_found" } as const;

    const [deal] = await tx
      .insert(deals)
      .values({
        workspaceId: input.workspaceId,
        leadId: lead.id,
        stageId: stage.id,
        ownerId: input.actorId,
        title: lead.name,
        position: await topPosition(tx, stage.id),
      })
      .returning({ id: deals.id });
    await tx.insert(leadEvents).values({
      workspaceId: input.workspaceId,
      leadId: lead.id,
      actorId: input.actorId,
      type: "stage_changed",
      data: { to: stage.name, dealId: deal.id },
    });
    await writeAudit(
      { action: "deal.created", workspaceId: input.workspaceId, actorId: input.actorId, targetType: "deal", targetId: deal.id },
      tx,
    );
    return { ok: true, dealId: deal.id, created: true } as const;
  });
}

export type MoveDealResult = { ok: true } | { ok: false; reason: "not_found" };

/** Moves a deal to a stage and position, recording the change on the lead's timeline. */
export async function moveDeal(input: {
  workspaceId: string;
  dealId: string;
  stageId: string;
  position: number;
  actorId: string | null;
  now?: Date;
}): Promise<MoveDealResult> {
  const now = input.now ?? new Date();
  const result = await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ deal: deals, stage: pipelineStages })
      .from(deals)
      .innerJoin(pipelineStages, eq(pipelineStages.id, deals.stageId))
      .where(and(eq(deals.id, input.dealId), eq(deals.workspaceId, input.workspaceId)))
      .limit(1);
    const [to] = await tx
      .select()
      .from(pipelineStages)
      .where(and(eq(pipelineStages.id, input.stageId), eq(pipelineStages.workspaceId, input.workspaceId)))
      .limit(1);
    if (!row || !to) return { ok: false, reason: "not_found" } as const;

    await tx
      .update(deals)
      .set({ stageId: to.id, position: input.position, ...outcomeFields(row.stage, to, row.deal, now) })
      .where(eq(deals.id, row.deal.id));

    if (row.stage.id !== to.id) {
      await tx.insert(leadEvents).values({
        workspaceId: input.workspaceId,
        leadId: row.deal.leadId,
        actorId: input.actorId,
        type: stageEvent(to),
        data: { from: row.stage.name, to: to.name, dealId: row.deal.id },
      });
      await writeAudit(
        {
          action: "deal.moved",
          workspaceId: input.workspaceId,
          actorId: input.actorId,
          actorType: input.actorId ? "user" : "system",
          targetType: "deal",
          targetId: row.deal.id,
          metadata: { from: row.stage.key, to: to.key },
        },
        tx,
      );
    }
    const replied = row.stage.id !== to.id && to.key === "replied";
    return { ok: true, replied: replied ? { leadId: row.deal.leadId } : null } as const;
  });
  if (!result.ok) return result;
  if (result.replied) {
    await notifyReplyLogged({
      workspaceId: input.workspaceId,
      dealId: input.dealId,
      leadId: result.replied.leadId,
      actorId: input.actorId,
    });
  }
  return { ok: true };
}

/**
 * Moves a lead's deal forward to a stage (creating the deal when the lead
 * is not on the pipeline yet). Never moves a deal backwards or out of Won
 * or Lost, so automatic moves cannot undo the user's own.
 */
export async function advanceLeadToStage(input: {
  workspaceId: string;
  leadId: string;
  stageKey: PipelineStageKey;
  actorId: string | null;
  ownerId?: string | null;
}): Promise<{ ok: boolean; dealId: string | null; moved: boolean }> {
  const ownerId = input.ownerId ?? input.actorId;
  let [current] = await db
    .select({ deal: deals, stage: pipelineStages })
    .from(deals)
    .innerJoin(pipelineStages, eq(pipelineStages.id, deals.stageId))
    .where(and(eq(deals.workspaceId, input.workspaceId), eq(deals.leadId, input.leadId)))
    .orderBy(desc(deals.createdAt))
    .limit(1);

  if (!current) {
    if (!ownerId) return { ok: false, dealId: null, moved: false };
    const added = await addLeadToPipeline({ workspaceId: input.workspaceId, leadId: input.leadId, actorId: ownerId });
    if (!added.ok) return { ok: false, dealId: null, moved: false };
    [current] = await db
      .select({ deal: deals, stage: pipelineStages })
      .from(deals)
      .innerJoin(pipelineStages, eq(pipelineStages.id, deals.stageId))
      .where(eq(deals.id, added.dealId))
      .limit(1);
  }

  const target = await stageByKey(db, input.workspaceId, input.stageKey);
  if (!current || !target) return { ok: false, dealId: current?.deal.id ?? null, moved: false };
  if (current.stage.kind !== "open" || current.stage.position >= target.position) {
    return { ok: true, dealId: current.deal.id, moved: false };
  }

  const position = await topPosition(db, target.id);
  const moved = await moveDeal({
    workspaceId: input.workspaceId,
    dealId: current.deal.id,
    stageId: target.id,
    position,
    actorId: input.actorId,
  });
  return { ok: moved.ok, dealId: current.deal.id, moved: moved.ok };
}
