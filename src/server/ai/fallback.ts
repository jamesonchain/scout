import { type AiProvider, isQuotaError, type JsonRequest, type JsonResponse } from "./types";

/**
 * Asks the primary model, and when it answers with a rate limit or quota
 * error, sends the same request to the fallback model. Any other error is
 * the primary's to report. The response names the model that answered.
 */
export function createFallbackProvider(primary: AiProvider, fallback: AiProvider): AiProvider {
  return {
    name: primary.name,
    model: primary.model,
    async generateJson(request: JsonRequest): Promise<JsonResponse> {
      try {
        const response = await primary.generateJson(request);
        return { ...response, model: response.model ?? primary.model };
      } catch (error) {
        if (!isQuotaError(error)) throw error;
        const response = await fallback.generateJson(request);
        return { ...response, model: response.model ?? fallback.model, fallbackFrom: primary.model };
      }
    },
  };
}
