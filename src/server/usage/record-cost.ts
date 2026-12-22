import "server-only";
import * as Sentry from "@sentry/nextjs";
import { db } from "@/db";
import { usageCosts, type CostProvider } from "@/db/schema/usage-costs";

export type RecordCostInput = {
  provider: CostProvider;
  operation: string;
  /** Price of one unit; multiplied by `units`. */
  unitCostMicroUsd: number;
  units?: number;
  workspaceId?: string | null;
  referenceType?: string;
  referenceId?: string;
  metadata?: Record<string, unknown>;
};

/**
 * Records one paid external call. Never throws: a failed cost write must not
 * break the user-facing action, so failures are reported to Sentry instead.
 */
export async function recordCost(input: RecordCostInput): Promise<void> {
  try {
    await db.insert(usageCosts).values({
      provider: input.provider,
      operation: input.operation,
      units: input.units ?? 1,
      costMicroUsd: Math.round(input.unitCostMicroUsd * (input.units ?? 1)),
      workspaceId: input.workspaceId ?? null,
      referenceType: input.referenceType,
      referenceId: input.referenceId,
      metadata: input.metadata,
    });
  } catch (error) {
    Sentry.captureException(error, { tags: { area: "usage_costs" } });
    console.error("Failed to record usage cost", error);
  }
}
