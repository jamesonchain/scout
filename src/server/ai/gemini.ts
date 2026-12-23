import { GoogleGenAI } from "@google/genai";
import { supportsStructuredOutput } from "@/config/ai";
import { EXTERNAL_CALL_TIMEOUT_MS } from "@/config/runtime";
import { AiError, type AiProvider, type JsonRequest, type JsonResponse } from "./types";

const TIMEOUT_MS = EXTERNAL_CALL_TIMEOUT_MS;

/** The slice of the Gemini SDK this adapter calls; tests pass a stub. */
export type GeminiClient = {
  interactions: {
    create(
      params: {
        model: string;
        system_instruction: string;
        input: string;
        store: boolean;
        response_format?: { type: "text"; mime_type: "application/json"; schema: Record<string, unknown> };
        generation_config: { max_output_tokens?: number; temperature?: number; thinking_level: "minimal" };
      },
      options: { timeout_ms: number },
    ): Promise<{
      output_text?: string;
      usage?: { total_input_tokens?: number; total_output_tokens?: number; total_thought_tokens?: number };
    }>;
  };
};

const statusOf = (error: unknown) =>
  typeof error === "object" && error && "status" in error && typeof error.status === "number"
    ? error.status
    : undefined;

/** For models without a schema parameter: the schema goes in the instructions instead. */
export function withSchemaInstructions(system: string, schema: Record<string, unknown>): string {
  return `${system}\n\nReply with one JSON object only, no other text and no code fences. It must match this JSON Schema:\n${JSON.stringify(schema)}`;
}

/** Rate limits, timeouts and server errors are worth another try. */
function isRetryable(status: number | undefined) {
  return status === undefined || status === 408 || status === 429 || status >= 500;
}

/**
 * Gemini adapter, using the Interactions API with a JSON response schema.
 * `store: false` keeps prompts (which contain prospects' site content) off
 * Google's servers after the call. Thinking is kept minimal: copywriting
 * from supplied facts does not need it and thought tokens are billed.
 */
export function createGeminiProvider(options: { client: GeminiClient; model: string }): AiProvider {
  const { client, model } = options;
  const structured = supportsStructuredOutput(model);
  return {
    name: "gemini",
    model,
    async generateJson(request: JsonRequest): Promise<JsonResponse> {
      let interaction;
      try {
        interaction = await client.interactions.create(
          {
            model,
            system_instruction: structured ? request.system : withSchemaInstructions(request.system, request.schema),
            input: request.prompt,
            store: false,
            ...(structured
              ? { response_format: { type: "text" as const, mime_type: "application/json" as const, schema: request.schema } }
              : {}),
            generation_config: {
              max_output_tokens: request.maxOutputTokens,
              temperature: request.temperature,
              thinking_level: "minimal",
            },
          },
          { timeout_ms: TIMEOUT_MS },
        );
      } catch (error) {
        const status = statusOf(error);
        throw new AiError(`Gemini request failed${status ? ` (${status})` : ""}`, isRetryable(status), {
          cause: error,
          status,
        });
      }

      const usage = {
        inputTokens: interaction.usage?.total_input_tokens ?? 0,
        // Thought tokens are billed at the output rate.
        outputTokens: (interaction.usage?.total_output_tokens ?? 0) + (interaction.usage?.total_thought_tokens ?? 0),
      };
      const text = interaction.output_text?.trim();
      if (!text) throw new AiError("Gemini returned an empty answer", true);
      return { text, usage };
    },
  };
}

/** Real SDK client for an API key. */
export function geminiClient(apiKey: string): GeminiClient {
  return new GoogleGenAI({ apiKey }) as unknown as GeminiClient;
}
