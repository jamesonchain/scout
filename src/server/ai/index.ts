import "server-only";
import { DEFAULT_AI_FALLBACK_MODEL, DEFAULT_AI_MODEL } from "@/config/ai";
import { env } from "@/env";
import { isOfflineE2e } from "@/lib/offline-e2e";
import { offlineAi } from "@/server/e2e/offline-ai";
import { recordCost } from "@/server/usage/record-cost";
import { createFallbackProvider } from "./fallback";
import type { CostSink } from "./generate-object";
import { createGeminiProvider, geminiClient } from "./gemini";
import type { AiProvider } from "./types";

export { generateObject } from "./generate-object";
export { AiError, type AiProvider } from "./types";

let provider: AiProvider | null = null;

/** Whether AI writing is turned on. Off unless AI_ENABLED is "true": outreach then uses templates only. */
export function isAiEnabled(): boolean {
  return env.AI_ENABLED === "true";
}

/**
 * The configured AI provider, or null when AI is turned off or AI_API_KEY
 * is not set, so nothing ever calls the provider while AI_ENABLED is off.
 * AI_MODEL answers first; on a rate limit or quota error the same request
 * goes to AI_FALLBACK_MODEL. Offline e2e runs get offlineAi.
 */
export function getAi(): AiProvider | null {
  if (!isAiEnabled()) return null;
  if (isOfflineE2e()) return offlineAi;
  if (!env.AI_API_KEY) return null;
  if (!provider) {
    const client = geminiClient(env.AI_API_KEY);
    const model = env.AI_MODEL ?? DEFAULT_AI_MODEL;
    const fallbackModel = env.AI_FALLBACK_MODEL ?? DEFAULT_AI_FALLBACK_MODEL;
    const primary = createGeminiProvider({ client, model });
    provider = fallbackModel === model ? primary : createFallbackProvider(primary, createGeminiProvider({ client, model: fallbackModel }));
  }
  return provider;
}

/** A cost sink that writes each AI call to usage_costs. */
export function aiCostRecorder(context: {
  operation: string;
  workspaceId?: string | null;
  referenceType?: string;
  referenceId?: string;
}): CostSink {
  return async ({ model, usage, costMicroUsd, attempt, fallbackFrom }) => {
    await recordCost({
      provider: "ai",
      operation: context.operation,
      unitCostMicroUsd: costMicroUsd,
      workspaceId: context.workspaceId,
      referenceType: context.referenceType,
      referenceId: context.referenceId,
      metadata: {
        model,
        attempt,
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        ...(fallbackFrom ? { fallbackFrom } : {}),
      },
    });
  };
}
