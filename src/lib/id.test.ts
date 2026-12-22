import { describe, expect, it } from "vitest";
import { newId, newSlug } from "@/lib/id";

describe("newId", () => {
  it("prefixes the id with an underscore separator", () => {
    expect(newId("ws")).toMatch(/^ws_[0-9A-Za-z]{20}$/);
  });

  it("returns an unprefixed id when no prefix is given", () => {
    expect(newId()).toMatch(/^[0-9A-Za-z]{20}$/);
  });

  it("respects a custom length", () => {
    expect(newId("x", 32)).toHaveLength(34);
  });

  it("does not repeat across many calls", () => {
    const ids = new Set(Array.from({ length: 5000 }, () => newId("t")));
    expect(ids.size).toBe(5000);
  });

  it("uses the full alphabet roughly evenly", () => {
    const counts = new Map<string, number>();
    const sample = Array.from({ length: 2000 }, () => newId(undefined, 31)).join("");
    for (const ch of sample) counts.set(ch, (counts.get(ch) ?? 0) + 1);
    expect(counts.size).toBe(62);
    const expected = sample.length / 62;
    for (const count of counts.values()) {
      expect(count).toBeGreaterThan(expected * 0.8);
      expect(count).toBeLessThan(expected * 1.2);
    }
  });
});

describe("newSlug", () => {
  it("returns a 12 character url-safe slug by default", () => {
    expect(newSlug()).toMatch(/^[0-9A-Za-z]{12}$/);
  });
});
