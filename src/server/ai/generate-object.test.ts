import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { generateObject, type CostSink } from "./generate-object";
import { AiError, type AiProvider, type JsonResponse } from "./types";

const schema = z.object({ headline: z.string().min(1) });
const usage = { inputTokens: 1000, outputTokens: 100 };

function provider(...answers: Array<JsonResponse | Error>): AiProvider & { calls: number } {
  const queue = [...answers];
  const p = {
    name: "fake",
    model: "gemini-3.5-flash-lite",
    calls: 0,
    async generateJson() {
      p.calls++;
      const next = queue.shift();
      if (!next) throw new Error("no more answers");
      if (next instanceof Error) throw next;
      return next;
    },
  };
  return p;
}

const base = { schema, system: "s", prompt: "p" };

describe("generateObject", () => {
  it("returns the parsed object and records the cost", async () => {
    const onCost = vi.fn<CostSink>().mockResolvedValue();
    const result = await generateObject({ ...base, provider: provider({ text: '{"headline":"Hi"}', usage }), onCost });
    expect(result).toEqual({ headline: "Hi" });
    // 1000 × $0.30/M + 100 × $2.50/M = 300 + 250 µ$.
    expect(onCost).toHaveBeenCalledWith({ model: "gemini-3.5-flash-lite", usage, costMicroUsd: 550, attempt: 1 });
  });

  it("bills the model that answered when a fallback did", async () => {
    const onCost = vi.fn<CostSink>().mockResolvedValue();
    const answer = { text: '{"headline":"Hi"}', usage, model: "gemma-4-31b-it", fallbackFrom: "gemini-3.5-flash-lite" };
    await generateObject({ ...base, provider: provider(answer), onCost });
    expect(onCost).toHaveBeenCalledWith({
      model: "gemma-4-31b-it",
      usage,
      costMicroUsd: 550,
      attempt: 1,
      fallbackFrom: "gemini-3.5-flash-lite",
    });
  });

  it("retries once when the answer fails validation, billing both calls", async () => {
    const onCost = vi.fn<CostSink>().mockResolvedValue();
    const p = provider({ text: '{"headline":""}', usage }, { text: '{"headline":"Fixed"}', usage });
    expect(await generateObject({ ...base, provider: p, onCost })).toEqual({ headline: "Fixed" });
    expect(onCost).toHaveBeenCalledTimes(2);
  });

  it("gives up after two bad answers", async () => {
    const p = provider({ text: "not json", usage }, { text: "still not", usage });
    await expect(generateObject({ ...base, provider: p, onCost: async () => {} })).rejects.toThrow(
      "did not match the expected format",
    );
    expect(p.calls).toBe(2);
  });

  it("retries a retryable provider error", async () => {
    const p = provider(new AiError("busy", true), { text: '{"headline":"Ok"}', usage });
    expect(await generateObject({ ...base, provider: p, onCost: async () => {} })).toEqual({ headline: "Ok" });
  });

  it("does not retry a permanent provider error", async () => {
    const p = provider(new AiError("bad key", false), { text: '{"headline":"Ok"}', usage });
    await expect(generateObject({ ...base, provider: p, onCost: async () => {} })).rejects.toThrow("bad key");
    expect(p.calls).toBe(1);
  });

  it("wraps unknown errors after the last attempt", async () => {
    const p = provider(new Error("socket"), new Error("socket"));
    await expect(generateObject({ ...base, provider: p, onCost: async () => {} })).rejects.toMatchObject({
      name: "AiError",
      message: "The model could not be reached",
    });
  });
});

describe("generateObject modelSchema", () => {
  it("shows the model schema but validates with the main schema", async () => {
    let sent: Record<string, unknown> | undefined;
    const p: AiProvider = {
      name: "fake",
      model: "m",
      async generateJson(request) {
        sent = request.schema;
        return { text: '{"headline":"  Hi  "}', usage };
      },
    };
    const lenient = z.object({ headline: z.string().transform((s) => s.trim()) });
    const strict = z.object({ headline: z.string().max(5) });
    const result = await generateObject({ ...base, schema: lenient, modelSchema: strict, provider: p, onCost: async () => {} });
    expect(result).toEqual({ headline: "Hi" });
    expect(sent).toMatchObject({ properties: { headline: { maxLength: 5 } } });
  });
});
