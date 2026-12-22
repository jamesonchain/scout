import { describe, expect, it } from "vitest";
import { pickHeadingFont } from "./heading-font";

describe("pickHeadingFont", () => {
  it("prefers a font used for headings", () => {
    expect(pickHeadingFont([{ name: "Inter", usage: "body" }, { name: "Lora", usage: "headings, title" }])).toBe("Lora");
  });

  it("falls back to the first font", () => {
    expect(pickHeadingFont([{ name: "Inter" }, { name: "Lora" }])).toBe("Inter");
  });

  it("returns null when there are no fonts", () => {
    expect(pickHeadingFont([])).toBeNull();
    expect(pickHeadingFont(null)).toBeNull();
  });
});
