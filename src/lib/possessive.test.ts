import { describe, expect, it } from "vitest";
import { possessive } from "./possessive";

describe("possessive", () => {
  it("adds ’s to most names", () => {
    expect(possessive("Acme Plumbing")).toBe("Acme Plumbing’s");
  });

  it("adds only an apostrophe after a final s", () => {
    expect(possessive("Riley's Roofing & Exteriors")).toBe("Riley's Roofing & Exteriors’");
    expect(possessive("BOSS")).toBe("BOSS’");
  });
});
