import { describe, expect, it } from "vitest";
import { aiCostMicroUsd, AI_TOKEN_PRICES, DEFAULT_AI_FALLBACK_MODEL, DEFAULT_AI_MODEL, FALLBACK_PRICE, supportsStructuredOutput } from "./ai";

describe("aiCostMicroUsd", () => {
  it("prices the default model", () => {
    expect(AI_TOKEN_PRICES[DEFAULT_AI_MODEL]).toBeDefined();
    // 2,000 in at $0.30/M = 600 µ$, 500 out at $2.50/M = 1,250 µ$.
    expect(aiCostMicroUsd(DEFAULT_AI_MODEL, { inputTokens: 2000, outputTokens: 500 })).toBe(1850);
  });

  it("prices the fallback model no lower than the primary", () => {
    const usage = { inputTokens: 2000, outputTokens: 500 };
    expect(AI_TOKEN_PRICES[DEFAULT_AI_FALLBACK_MODEL]).toBeDefined();
    expect(aiCostMicroUsd(DEFAULT_AI_FALLBACK_MODEL, usage)).toBeGreaterThanOrEqual(aiCostMicroUsd(DEFAULT_AI_MODEL, usage));
  });

  it("rounds fractions up so tiny calls still cost something", () => {
    expect(aiCostMicroUsd(DEFAULT_AI_MODEL, { inputTokens: 1, outputTokens: 0 })).toBe(1);
  });

  it("is zero for zero tokens", () => {
    expect(aiCostMicroUsd(DEFAULT_AI_MODEL, { inputTokens: 0, outputTokens: 0 })).toBe(0);
  });

  it("uses the fallback price for unknown models", () => {
    const usage = { inputTokens: 1_000_000, outputTokens: 1_000_000 };
    expect(aiCostMicroUsd("some-future-model", usage)).toBe(FALLBACK_PRICE.input + FALLBACK_PRICE.output);
  });
});

describe("supportsStructuredOutput", () => {
  it("is on for Gemini and off for Gemma", () => {
    expect(supportsStructuredOutput("gemini-3.5-flash-lite")).toBe(true);
    expect(supportsStructuredOutput("gemma-4-31b-it")).toBe(false);
    expect(supportsStructuredOutput("Gemma-4-26b-a4b-it")).toBe(false);
  });
});
