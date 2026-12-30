import "server-only";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { cache } from "react";
import { db, type Database, type Transaction } from "@/db";
import { creditLedger, type CreditReason } from "@/db/schema/credit-ledger";
import { leadEvents } from "@/db/schema/lead-events";
import { leads } from "@/db/schema/leads";
import { chainLeadIds } from "@/server/leads/chains";
import { unreachableLeadIds } from "@/server/leads/reach";

type Executor = Database | Transaction;

export type GrantCreditsInput = {
  workspaceId: string;
  amount: number;
  reason: CreditReason;
  /** Unique per business event, e.g. "trial:ws_…" or "order:ord_…". */
  idempotencyKey: string;
  orderId?: string;
  actorId?: string;
  note?: string;
};

/**
 * Adds credits to a workspace. Idempotent: a second call with the same key
 * is a no-op and returns false.
 */
export async function grantCredits(input: GrantCreditsInput, executor: Executor = db) {
  if (!Number.isInteger(input.amount) || input.amount <= 0) {
    throw new Error(`grantCredits expects a positive integer, got ${input.amount}`);
  }
  const rows = await executor
    .insert(creditLedger)
    .values({
      workspaceId: input.workspaceId,
      delta: input.amount,
      reason: input.reason,
      idempotencyKey: input.idempotencyKey,
      orderId: input.orderId,
      actorId: input.actorId,
      note: input.note,
    })
    .onConflictDoNothing({ target: creditLedger.idempotencyKey })
    .returning({ id: creditLedger.id });
  return rows.length > 0;
}

/**
 * Serializes credit changes for one workspace until the transaction ends, so
 * two requests can never spend or revoke the same credit.
 */
export async function lockWorkspaceCredits(tx: Transaction, workspaceId: string) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`credits:${workspaceId}`}))`);
}

/** Current credit balance: the sum of every ledger entry for the workspace. */
export async function getCreditBalance(workspaceId: string, executor: Executor = db) {
  const [row] = await executor
    .select({ balance: sql<number>`coalesce(sum(${creditLedger.delta}), 0)::int` })
    .from(creditLedger)
    .where(eq(creditLedger.workspaceId, workspaceId));
  return row?.balance ?? 0;
}

export type CreditSummary = {
  /** Credits available now. */
  balance: number;
  /** All credits ever granted (trial, purchases, top ups, renewals). */
  granted: number;
  /** Credits spent on leads, net of refunds and adjustments. */
  used: number;
};

/** Balance plus lifetime grants, for the credits meter. */
export async function getCreditSummary(
  workspaceId: string,
  executor: Executor = db,
): Promise<CreditSummary> {
  const [row] = await executor
    .select({
      balance: sql<number>`coalesce(sum(${creditLedger.delta}), 0)::int`,
      granted: sql<number>`coalesce(sum(${creditLedger.delta}) filter (where ${creditLedger.delta} > 0), 0)::int`,
    })
    .from(creditLedger)
    .where(eq(creditLedger.workspaceId, workspaceId));
  const balance = row?.balance ?? 0;
  const granted = row?.granted ?? 0;
  return { balance, granted, used: Math.max(0, granted - balance) };
}

/** getCreditSummary once per request, so the app shell and the page share one query. */
export const getRequestCreditSummary = cache((workspaceId: string) => getCreditSummary(workspaceId));

export type UnlockResult =
  /** balance is what is left after charging; missing when nothing was charged. */
  | { ok: true; charged: string[]; balance?: number }
  | { ok: false; needed: number; balance: number };

/**
 * Spends one credit for each lead that has not been unlocked yet, and marks
 * those leads unlocked. All or nothing: if the workspace cannot pay for
 * every lead, nothing is charged. A per-workspace lock stops two requests
 * from spending the same credit, and a key per lead means a lead is never
 * charged twice. A lead Scout has already found no way to reach, and a
 * branch of a chain or franchise, unlock for free and are left out of
 * `charged`.
 */
export async function unlockLeads(input: {
  workspaceId: string;
  leadIds: string[];
  actorId?: string | null;
}): Promise<UnlockResult> {
  if (input.leadIds.length === 0) return { ok: true, charged: [] };
  return db.transaction(async (tx) => {
    await lockWorkspaceCredits(tx, input.workspaceId);
    const locked = await tx
      .select({ id: leads.id })
      .from(leads)
      .where(and(eq(leads.workspaceId, input.workspaceId), inArray(leads.id, input.leadIds), isNull(leads.unlockedAt)));
    if (locked.length === 0) return { ok: true as const, charged: [] };

    // Scout already looked and found no way to reach these, or they are
    // branches of a chain with its own marketing team: they open for free.
    const lockedIds = locked.map((l) => l.id);
    const [unreachable, chains] = await Promise.all([unreachableLeadIds(lockedIds, tx), chainLeadIds(lockedIds, tx)]);
    const free = new Set([...unreachable, ...chains]);
    if (free.size > 0) {
      const freeIds = [...free];
      await tx.update(leads).set({ unlockedAt: new Date() }).where(inArray(leads.id, freeIds));
      await tx.insert(leadEvents).values(
        freeIds.map((leadId) => ({
          workspaceId: input.workspaceId,
          leadId,
          actorId: input.actorId ?? null,
          type: "unlocked" as const,
          data: chains.has(leadId) ? { free: true, reason: "chain" } : { free: true },
        })),
      );
    }
    const ids = locked.map((l) => l.id).filter((id) => !free.has(id));
    if (ids.length === 0) return { ok: true as const, charged: [] };

    const balance = await getCreditBalance(input.workspaceId, tx);
    if (balance < ids.length) return { ok: false as const, needed: ids.length, balance };

    await tx
      .insert(creditLedger)
      .values(
        ids.map((leadId) => ({
          workspaceId: input.workspaceId,
          delta: -1,
          reason: "lead_unlock" as const,
          leadId,
          actorId: input.actorId ?? null,
          idempotencyKey: `unlock:${leadId}`,
        })),
      )
      .onConflictDoNothing({ target: creditLedger.idempotencyKey });
    await tx.update(leads).set({ unlockedAt: new Date() }).where(inArray(leads.id, ids));
    await tx.insert(leadEvents).values(
      ids.map((leadId) => ({ workspaceId: input.workspaceId, leadId, actorId: input.actorId ?? null, type: "unlocked" as const })),
    );
    return { ok: true as const, charged: ids, balance: balance - ids.length };
  });
}
