import { describe, expect, it } from "vitest";
import { safeRedirect } from "@/lib/safe-redirect";

describe("safeRedirect", () => {
  it.each([
    ["/overview", "/overview"],
    ["/searches/srch_1?tab=leads#top", "/searches/srch_1?tab=leads#top"],
  ])("keeps relative path %s", (input, expected) => {
    expect(safeRedirect(input, "/fallback")).toBe(expected);
  });

  it.each([
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "javascript:alert(1)",
    "evil.com",
    "",
    null,
    undefined,
  ])("rejects %j", (input) => {
    expect(safeRedirect(input, "/fallback")).toBe("/fallback");
  });
});
