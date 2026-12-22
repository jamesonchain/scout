import type { AiUsage } from "@/config/ai";

export type { AiUsage };

/** One request for a JSON answer that matches a JSON Schema. */
export type JsonRequest = {
  /** Who the model is and the rules it must follow. */
  system: string;
  /** The task and its data. */
  prompt: string;
  /** JSON Schema the answer must match. */
  schema: Record<string, unknown>;
  maxOutputTokens?: number;
  temperature?: number;
};

export type JsonResponse = { text: string; usage: AiUsage };

/**
 * The only surface the app uses to talk to a language model. Swapping
 * providers means writing one new adapter that implements this.
 */
export interface AiProvider {
  /** Short provider id, e.g. "gemini". */
  readonly name: string;
  readonly model: string;
  generateJson(request: JsonRequest): Promise<JsonResponse>;
}

/** A model call failed or returned something unusable. */
export class AiError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = "AiError";
  }
}
