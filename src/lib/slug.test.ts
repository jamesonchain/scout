import { describe, expect, it } from "vitest";
import { slugify } from "@/lib/slug";

describe("slugify", () => {
  it.each([
    ["Jane Doe Studio", "jane-doe-studio"],
    ["  Spaces   everywhere ", "spaces-everywhere"],
    ["Café Délice", "cafe-delice"],
    ["Smith & Sons", "smith-and-sons"],
    ["web--design!!", "web-design"],
    ["UPPER case 123", "upper-case-123"],
    ["Jane's workspace", "janes-workspace"],
    ["James’ studio", "james-studio"],
  ])("slugifies %j as %j", (input, expected) => {
    expect(slugify(input)).toBe(expected);
  });

  it("falls back when nothing usable remains", () => {
    expect(slugify("!!!")).toBe("workspace");
    expect(slugify("东京", { fallback: "team" })).toBe("team");
  });

  it("truncates without leaving a trailing hyphen", () => {
    expect(slugify("abcd efgh", { maxLength: 5 })).toBe("abcd");
  });
});
