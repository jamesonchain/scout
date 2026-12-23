import { describe, expect, it } from "vitest";
import {
  EXTERNAL_CALL_TIMEOUT_MS,
  FUNCTION_LIMIT_SECONDS,
  INNGEST_CHECKPOINT_SECONDS,
  STREAM_LIMIT_MS,
} from "./runtime";

describe("host time limits", () => {
  const limitMs = FUNCTION_LIMIT_SECONDS * 1000;

  it("let the slowest step start at the checkpoint cut off and still finish, with room for a cold start", () => {
    expect(INNGEST_CHECKPOINT_SECONDS * 1000 + EXTERNAL_CALL_TIMEOUT_MS).toBeLessThanOrEqual(limitMs - 5_000);
  });

  it("close progress streams before the function is stopped", () => {
    expect(STREAM_LIMIT_MS).toBeLessThan(limitMs);
  });
});
