import "server-only";
import { DEFAULT_AI_MODEL } from "@/config/ai";
import { env } from "@/env";
import { isOfflineE2e } from "@/lib/offline-e2e";
import { offlineAi } from "@/server/e2e/offline-ai";
import { recordCost } from "@/server/usage/record-cost";
import type { CostSink } from "./generate-object";
import { createGeminiProvider, geminiClient } from "./gemini";
import type { AiProvider } from "./types";

export { generateObject } from "./generate-object";
export { AiError, type AiProvider } from "./types";

let provider: AiProvider | null = null;

/** The configured AI provider, or null when AI_API_KEY is not set. Offline e2e runs get offlineAi. */
export function getAi(): AiProvider | null {
  if (isOfflineE2e()) return offlineAi;
  if (!env.AI_API_KEY) return null;
  provider ??= createGeminiProvider({
    client: geminiClient(env.AI_API_KEY),
    model: env.AI_MODEL ?? DEFAULT_AI_MODEL,
  });
  return provider;
}

/** A cost sink that writes each AI call to usage_costs. */
export function aiCostRecorder(context: {
  operation: string;
  workspaceId?: string | null;
  referenceType?: string;
  referenceId?: string;
}): CostSink {
  return async ({ model, usage, costMicroUsd, attempt }) => {
    await recordCost({
      provider: "ai",
      operation: context.operation,
      unitCostMicroUsd: costMicroUsd,
      workspaceId: context.workspaceId,
      referenceType: context.referenceType,
      referenceId: context.referenceId,
      metadata: { model, attempt, inputTokens: usage.inputTokens, outputTokens: usage.outputTokens },
    });
  };
}
