import "server-only";
import ContextDev from "context.dev";
import { UNIT_COSTS_MICRO_USD } from "@/config/costs";
import { EXTERNAL_CALL_TIMEOUT_MS } from "@/config/runtime";
import { env } from "@/env";
import { recordCost } from "@/server/usage/record-cost";

/** The parts of the Context.dev SDK Scout uses; tests pass a stub. */
export type ContextDevClient = Pick<ContextDev, "search" | "web" | "brand">;

let client: ContextDev | null = null;

/** Shared Context.dev client, or null when CONTEXT_DEV_API_KEY is not set. */
export function getContextDev(): ContextDevClient | null {
  if (!env.CONTEXT_DEV_API_KEY) return null;
  // No retries inside a call: three tries would overrun the function limit.
  // Each call is its own Inngest step, and Inngest retries the step instead.
  client ??= new ContextDev({ apiKey: env.CONTEXT_DEV_API_KEY, timeout: EXTERNAL_CALL_TIMEOUT_MS, maxRetries: 0 });
  return client;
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
