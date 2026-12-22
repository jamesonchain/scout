import { describe, expect, it } from "vitest";
import { clipText } from "./clip-text";

describe("clipText", () => {
  it("leaves short text alone, tidying whitespace", () => {
    expect(clipText("  Roof   repair ", 40)).toBe("Roof repair");
  });

  it("cuts at the last word that fits", () => {
    expect(clipText("Family owned and operated in Denver since 1998", 30)).toBe("Family owned and operated in");
  });

  it("drops dangling punctuation", () => {
    expect(clipText("Repairs, replacements, gutters and more", 23)).toBe("Repairs, replacements");
  });

  it("hard cuts one very long word", () => {
    expect(clipText("Supercalifragilisticexpialidocious", 10)).toBe("Supercalif");
  });

  it("never exceeds the limit", () => {
    const text = "word ".repeat(40);
    for (const max of [5, 17, 33, 64]) expect(clipText(text, max).length).toBeLessThanOrEqual(max);
  });
});
