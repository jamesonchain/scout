import "server-only";
import ContextDev from "context.dev";
import { UNIT_COSTS_MICRO_USD } from "@/config/costs";
import { env } from "@/env";
import { recordCost } from "@/server/usage/record-cost";

/** The parts of the Context.dev SDK Scout uses; tests pass a stub. */
export type ContextDevClient = Pick<ContextDev, "search" | "web" | "brand">;

let client: ContextDev | null = null;

/** Shared Context.dev client, or null when CONTEXT_DEV_API_KEY is not set. */
export function getContextDev(): ContextDevClient | null {
  if (!env.CONTEXT_DEV_API_KEY) return null;
  client ??= new ContextDev({ apiKey: env.CONTEXT_DEV_API_KEY, timeout: 150_000, maxRetries: 2 });
  return client;
}

type WithCredits = { key_metadata?: { credits_consumed?: number | null } | null };

/** Credits a call reported, or the documented price when it did not say. */
export function creditsUsed(response: WithCredits, expected: number): number {
  return response.key_metadata?.credits_consumed ?? expected;
}

/** Records the cost of one Context.dev call in usage_costs. */
export async function recordContextDevCost(input: {
  operation: string;
  credits: number;
  workspaceId?: string | null;
  referenceType?: string;
  referenceId?: string;
}) {
  if (input.credits <= 0) return;
  await recordCost({
    provider: "context_dev",
    operation: input.operation,
    unitCostMicroUsd: UNIT_COSTS_MICRO_USD.context_dev.credit,
    units: input.credits,
    workspaceId: input.workspaceId,
    referenceType: input.referenceType,
    referenceId: input.referenceId,
  });
}
