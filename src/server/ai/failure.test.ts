import { describe, expect, it } from "vitest";
import { classifyAiFailure } from "./failure";
import { AiError } from "./types";

const sdk = (message: string, status: number) => Object.assign(new Error(message), { status });

describe("classifyAiFailure", () => {
  it("spots billing that is not enabled from Google's 403", () => {
    const cause = sdk("403 The Gemini API free tier is not available for this project. To use the Gemini API, please set up billing", 403);
    expect(classifyAiFailure(new AiError("Gemini request failed (403)", false, { cause, status: 403 }))).toBe("billing");
  });

  it("calls a 429 a rate limit", () => {
    expect(classifyAiFailure(new AiError("Gemini request failed (429)", true, { status: 429 }))).toBe("rate_limit");
  });

  it("calls other refusals unavailable", () => {
    expect(classifyAiFailure(new AiError("Gemini request failed (403)", false, { cause: sdk("API key not valid", 403), status: 403 }))).toBe("unavailable");
    expect(classifyAiFailure(new AiError("AI is not configured. Set AI_API_KEY to write outreach emails.", false))).toBe("unavailable");
  });

  it("calls passing problems failed", () => {
    expect(classifyAiFailure(new AiError("Gemini request failed (503)", true, { status: 503 }))).toBe("failed");
    expect(classifyAiFailure(new Error("socket hang up"))).toBe("failed");
  });
});
