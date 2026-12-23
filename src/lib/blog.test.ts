import { describe, expect, it } from "vitest";
import { formatPostDate } from "./blog";

describe("formatPostDate", () => {
  it("formats an ISO date as a long US date", () => {
    expect(formatPostDate("2026-12-23")).toBe("December 23, 2026");
    expect(formatPostDate("2027-01-01")).toBe("January 1, 2027");
  });
});
