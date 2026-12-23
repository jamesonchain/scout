import {
  formatMoneyExact, describe, expect, it } from "vitest";
import { formatMoney, formatNumber, formatRelativeTime } from "@/lib/format";

const now = new Date("2026-12-22T12:00:00Z");
const ago = (s: number) => new Date(now.getTime() - s * 1000);

describe("formatRelativeTime", () => {
  it.each([
    [10, "just now"],
    [60 * 5, "5 minutes ago"],
    [60 * 60 * 3, "3 hours ago"],
    [60 * 60 * 24, "yesterday"],
    [60 * 60 * 24 * 14, "2 weeks ago"],
  ])("formats %s seconds ago as %j", (seconds, expected) => {
    expect(formatRelativeTime(ago(seconds), now)).toBe(expected);
  });

  it("formats future dates", () => {
    expect(formatRelativeTime(ago(-60 * 60 * 24 * 2), now)).toBe("in 2 days");
  });
});

describe("formatNumber", () => {
  it("adds thousands separators", () => expect(formatNumber(12345)).toBe("12,345"));
});

describe("formatMoney", () => {
  it("drops cents for whole amounts", () => expect(formatMoney(2900)).toBe("$29"));
  it("keeps cents otherwise", () => expect(formatMoney(2950)).toBe("$29.50"));
  it("formats large amounts", () => expect(formatMoney(149000)).toBe("$1,490"));
});

describe("formatMoneyExact", () => {
  it("always shows cents", () => {
    expect(formatMoneyExact(2900)).toBe("$29.00");
    expect(formatMoneyExact(123456)).toBe("$1,234.56");
  });

  it("shows losses with a minus sign", () => {
    expect(formatMoneyExact(-236)).toBe("-$2.36");
  });
});
