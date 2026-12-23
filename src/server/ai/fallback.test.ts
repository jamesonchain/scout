import { describe, expect, it, vi } from "vitest";
import { createFallbackProvider } from "./fallback";
import { AiError, type AiProvider, type JsonResponse } from "./types";

const request = { system: "s", prompt: "p", schema: { type: "object" } };
const usage = { inputTokens: 10, outputTokens: 5 };

function provider(model: string, answer: () => Promise<JsonResponse>): AiProvider & { generateJson: ReturnType<typeof vi.fn> } {
  return { name: "gemini", model, generateJson: vi.fn(answer) };
}

describe("createFallbackProvider", () => {
  it("answers with the primary model when it works", async () => {
    const primary = provider("gemini-3.5-flash-lite", async () => ({ text: "{}", usage }));
    const fallback = provider("gemma-4-31b-it", async () => ({ text: "{}", usage }));
    const result = await createFallbackProvider(primary, fallback).generateJson(request);
    expect(result).toEqual({ text: "{}", usage, model: "gemini-3.5-flash-lite" });
    expect(fallback.generateJson).not.toHaveBeenCalled();
  });

  it("sends the same request to the fallback on a rate limit or quota error", async () => {
    const primary = provider("gemini-3.5-flash-lite", async () => {
      throw new AiError("Gemini request failed (429)", true, { status: 429 });
    });
    const fallback = provider("gemma-4-31b-it", async () => ({ text: '{"ok":true}', usage }));
    const result = await createFallbackProvider(primary, fallback).generateJson(request);
    expect(fallback.generateJson).toHaveBeenCalledWith(request);
    expect(result).toEqual({ text: '{"ok":true}', usage, model: "gemma-4-31b-it", fallbackFrom: "gemini-3.5-flash-lite" });
  });

  it("does not fall back on other errors", async () => {
    for (const status of [400, 403, 503, undefined]) {
      const primary = provider("gemini-3.5-flash-lite", async () => {
        throw new AiError("failed", status === 503, { status });
      });
      const fallback = provider("gemma-4-31b-it", async () => ({ text: "{}", usage }));
      await expect(createFallbackProvider(primary, fallback).generateJson(request)).rejects.toThrow("failed");
      expect(fallback.generateJson).not.toHaveBeenCalled();
    }
  });

  it("reports the fallback's own error when both fail", async () => {
    const primary = provider("a", async () => {
      throw new AiError("primary 429", true, { status: 429 });
    });
    const fallback = provider("b", async () => {
      throw new AiError("fallback 429", true, { status: 429 });
    });
    await expect(createFallbackProvider(primary, fallback).generateJson(request)).rejects.toThrow("fallback 429");
  });

  it("keeps the primary's name and model", () => {
    const p = createFallbackProvider(provider("a", async () => ({ text: "{}", usage })), provider("b", async () => ({ text: "{}", usage })));
    expect([p.name, p.model]).toEqual(["gemini", "a"]);
  });
});
