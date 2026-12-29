import { describe, expect, it } from "vitest";
import { CELEBRATIONS, claimCelebration } from "./celebrations";

const memory = () => {
  const map = new Map<string, string>();
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
};

describe("claimCelebration", () => {
  it("celebrates once per kind and workspace", () => {
    const store = memory();
    expect(claimCelebration(store, "first-search", "ws_a")).toBe(true);
    expect(claimCelebration(store, "first-search", "ws_a")).toBe(false);
    expect(claimCelebration(store, "first-search", "ws_b")).toBe(true);
    expect(claimCelebration(store, "first-deal-won", "ws_a")).toBe(true);
  });

  it("never celebrates without storage, or when storage throws", () => {
    expect(claimCelebration(null, "first-report", "ws_a")).toBe(false);
    const broken = { getItem: () => null, setItem: () => { throw new Error("quota"); } };
    expect(claimCelebration(broken, "first-report", "ws_a")).toBe(false);
  });
});

describe("CELEBRATIONS copy", () => {
  it("counts leads in the first search message", () => {
    expect(CELEBRATIONS["first-search"].body(1)).toContain("your first lead");
    expect(CELEBRATIONS["first-search"].body(23)).toContain("23 leads");
  });
});
