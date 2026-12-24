import { describe, expect, it } from "vitest";
import { GUIDE_SECTIONS } from "@/content/guide";
import { matchSections } from "./guide-browser";

describe("matchSections", () => {
  it("shows everything for an empty search", () => {
    expect(matchSections(GUIDE_SECTIONS, "  ")).toHaveLength(GUIDE_SECTIONS.length);
  });

  it("finds sections by any word in them, ignoring case", () => {
    const ids = matchSections(GUIDE_SECTIONS, "WhatsApp").map((s) => s.id);
    expect(ids).toContain("templates");
    expect(ids).toContain("contacts");
  });

  it("needs every word to match", () => {
    expect(matchSections(GUIDE_SECTIONS, "refund credits").map((s) => s.id)).toEqual(["credits"]);
    expect(matchSections(GUIDE_SECTIONS, "zebra")).toEqual([]);
  });
});
