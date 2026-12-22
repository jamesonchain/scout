import "server-only";
import { eq, sql } from "drizzle-orm";
import { db, type Database, type Transaction } from "@/db";
import { creditLedger, type CreditReason } from "@/db/schema/credit-ledger";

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
