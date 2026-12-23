import { describe, expect, it } from "vitest";
import { activeSectionId, samePageHash, scrollTargetTop } from "./scroll";

describe("samePageHash", () => {
  const home = "https://scout.test/";

  it("reads a bare fragment", () => {
    expect(samePageHash("#pricing", home)).toBe("pricing");
  });

  it("reads a fragment on the current path", () => {
    expect(samePageHash("/#pricing", home)).toBe("pricing");
    expect(samePageHash("https://scout.test/#faq", home)).toBe("faq");
  });

  it("ignores fragments on other pages", () => {
    expect(samePageHash("/pricing#faq", home)).toBeNull();
    expect(samePageHash("https://other.test/#pricing", home)).toBeNull();
  });

  it("ignores links without a fragment", () => {
    expect(samePageHash("/", home)).toBeNull();
    expect(samePageHash("#", home)).toBeNull();
  });

  it("treats a different query string as another page", () => {
    expect(samePageHash("/?ref=x#pricing", home)).toBeNull();
  });

  it("decodes encoded ids", () => {
    expect(samePageHash("#how%20it", home)).toBe("how it");
  });

  it("returns null for an unparsable location", () => {
    expect(samePageHash("#pricing", "not a url")).toBeNull();
  });
});

describe("scrollTargetTop", () => {
  it("leaves room for the header and a gap", () => {
    expect(scrollTargetTop(800, 200, 56)).toBe(800 + 200 - 56 - 16);
  });

  it("never scrolls above the page", () => {
    expect(scrollTargetTop(10, 0, 56)).toBe(0);
  });

  it("rounds to whole pixels", () => {
    expect(scrollTargetTop(100.6, 0, 56, 0)).toBe(45);
  });
});

describe("activeSectionId", () => {
  const sections = [
    { id: "features", top: -400, bottom: 100 },
    { id: "examples", top: 100, bottom: 900 },
  ];

  it("picks the section under the probe line", () => {
    expect(activeSectionId(sections, 50)).toBe("features");
    expect(activeSectionId(sections, 100)).toBe("examples");
  });

  it("returns null outside every section", () => {
    expect(activeSectionId(sections, 950)).toBeNull();
    expect(activeSectionId([], 10)).toBeNull();
  });
});
