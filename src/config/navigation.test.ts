import { describe, expect, it } from "vitest";
import { MAIN_NAV, SECONDARY_NAV, isActive } from "@/config/navigation";

describe("isActive", () => {
  it("matches the exact page", () => expect(isActive("/searches", "/searches")).toBe(true));
  it("matches sub-pages", () => expect(isActive("/searches/srch_1", "/searches")).toBe(true));
  it("ignores pages that only share a prefix", () =>
    expect(isActive("/searchesx", "/searches")).toBe(false));
});

describe("navigation", () => {
  it("has unique shortcuts", () => {
    const keys = [...MAIN_NAV, ...SECONDARY_NAV].map((i) => i.shortcut.join(""));
    expect(new Set(keys).size).toBe(keys.length);
  });
});
