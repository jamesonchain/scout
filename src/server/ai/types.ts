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

export type JsonResponse = {
  text: string;
  usage: AiUsage;
  /** The model that answered, when it differs from the provider's (a fallback did). */
  model?: string;
  /** The model that was asked first, when a fallback answered instead. */
  fallbackFrom?: string;
};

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
  /** The provider's HTTP status, when it sent one. */
  readonly status?: number;

  constructor(
    message: string,
    readonly retryable: boolean,
    options?: { cause?: unknown; status?: number },
  ) {
    super(message, options);
    this.name = "AiError";
    this.status = options?.status;
  }
}

/** A rate limit or used up quota (HTTP 429, RESOURCE_EXHAUSTED): another model may still answer. */
export function isQuotaError(error: unknown): boolean {
  return error instanceof AiError && error.status === 429;
}
