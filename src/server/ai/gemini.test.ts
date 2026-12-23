import { describe, expect, it, vi } from "vitest";
import { createGeminiProvider, type GeminiClient } from "./gemini";
import { AiError } from "./types";

const request = { system: "Be brief.", prompt: "Say hi", schema: { type: "object" }, maxOutputTokens: 200 };

function stub(create: GeminiClient["interactions"]["create"]): GeminiClient {
  return { interactions: { create } };
}

describe("createGeminiProvider", () => {
  it("sends a JSON schema request that is not stored", async () => {
    const create = vi.fn<GeminiClient["interactions"]["create"]>().mockResolvedValue({
      output_text: '{"hi":true}',
      usage: { total_input_tokens: 40, total_output_tokens: 10, total_thought_tokens: 5 },
    });
    const ai = createGeminiProvider({ client: stub(create), model: "gemini-test" });

    const result = await ai.generateJson(request);

    expect(result).toEqual({ text: '{"hi":true}', usage: { inputTokens: 40, outputTokens: 15 } });
    const [params, options] = create.mock.calls[0];
    expect(params).toMatchObject({
      model: "gemini-test",
      system_instruction: "Be brief.",
      input: "Say hi",
      store: false,
      response_format: { type: "text", mime_type: "application/json", schema: { type: "object" } },
      generation_config: { max_output_tokens: 200, thinking_level: "minimal" },
    });
    expect(options.timeout_ms).toBeGreaterThan(0);
  });

  it("puts the schema in the instructions for models without a schema parameter", async () => {
    const create = vi.fn<GeminiClient["interactions"]["create"]>().mockResolvedValue({ output_text: "{}" });
    const ai = createGeminiProvider({ client: stub(create), model: "gemma-4-31b-it" });
    await ai.generateJson(request);
    const [params] = create.mock.calls[0];
    expect(params.response_format).toBeUndefined();
    expect(params.system_instruction).toContain("Be brief.");
    expect(params.system_instruction).toContain('{"type":"object"}');
    expect(params.generation_config.thinking_level).toBe("minimal");
  });

  it("keeps the HTTP status on the error", async () => {
    const ai = createGeminiProvider({
      client: stub(async () => Promise.reject(Object.assign(new Error("quota"), { status: 429 }))),
      model: "m",
    });
    await expect(ai.generateJson(request)).rejects.toMatchObject({ status: 429, retryable: true });
  });

  it("treats missing usage as zero tokens", async () => {
    const ai = createGeminiProvider({ client: stub(async () => ({ output_text: "{}" })), model: "m" });
    expect((await ai.generateJson(request)).usage).toEqual({ inputTokens: 0, outputTokens: 0 });
  });

  it("rejects an empty answer as retryable", async () => {
    const ai = createGeminiProvider({ client: stub(async () => ({ output_text: "  " })), model: "m" });
    await expect(ai.generateJson(request)).rejects.toMatchObject({ name: "AiError", retryable: true });
  });

  it("marks rate limits and server errors retryable", async () => {
    for (const status of [429, 503]) {
      const ai = createGeminiProvider({
        client: stub(async () => Promise.reject(Object.assign(new Error("x"), { status }))),
        model: "m",
      });
      await expect(ai.generateJson(request)).rejects.toMatchObject({ retryable: true });
    }
  });

  it("marks bad requests and auth errors as not retryable", async () => {
    for (const status of [400, 403]) {
      const ai = createGeminiProvider({
        client: stub(async () => Promise.reject(Object.assign(new Error("x"), { status }))),
        model: "m",
      });
      const error = await ai.generateJson(request).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(AiError);
      expect(error).toMatchObject({ retryable: false, message: `Gemini request failed (${status})` });
    }
  });
});
