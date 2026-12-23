import type { z } from "zod";
import { aiCostMicroUsd } from "@/config/ai";
import { parseModelJson, toModelSchema } from "./schema";
import { AiError, type AiProvider, type AiUsage } from "./types";

export type CostSink = (call: {
  /** The model that answered and was billed. */
  model: string;
  usage: AiUsage;
  costMicroUsd: number;
  attempt: number;
  /** The model asked first, when a fallback answered instead. */
  fallbackFrom?: string;
}) => Promise<void>;

export type GenerateObjectInput<T> = {
  provider: AiProvider;
  /** Validates (and may transform) the answer. */
  schema: z.ZodType<T>;
  /** The shape shown to the model, when it should differ from `schema` (e.g. strict limits as hints). */
  modelSchema?: z.ZodType;
  system: string;
  prompt: string;
  maxOutputTokens?: number;
  temperature?: number;
  /** Called after every billed call, including failed attempts. */
  onCost: CostSink;
};

const MAX_ATTEMPTS = 2;

/**
 * Asks the model for an object matching `schema`. Answers that are not
 * valid JSON or fail validation are retried once, as are retryable
 * provider errors. Every call that returned tokens is reported to onCost.
 */
export async function generateObject<T>(input: GenerateObjectInput<T>): Promise<T> {
  const jsonSchema = toModelSchema(input.modelSchema ?? input.schema);
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let response;
    try {
      response = await input.provider.generateJson({
        system: input.system,
        prompt: input.prompt,
        schema: jsonSchema,
        maxOutputTokens: input.maxOutputTokens,
        temperature: input.temperature,
      });
    } catch (error) {
      lastError = error;
      if (error instanceof AiError && !error.retryable) throw error;
      continue;
    }

    const model = response.model ?? input.provider.model;
    await input.onCost({
      model,
      usage: response.usage,
      costMicroUsd: aiCostMicroUsd(model, response.usage),
      attempt,
      ...(response.fallbackFrom ? { fallbackFrom: response.fallbackFrom } : {}),
    });

    try {
      return input.schema.parse(parseModelJson(response.text));
    } catch (error) {
      lastError = new AiError("The model's answer did not match the expected format", true, { cause: error });
    }
  }

  if (lastError instanceof AiError) throw lastError;
  throw new AiError("The model could not be reached", true, { cause: lastError });
}
