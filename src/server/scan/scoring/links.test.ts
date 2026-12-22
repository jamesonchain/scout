import { describe, expect, it } from "vitest";
import { scoreLinks } from "./links";
import { healthyInput } from "./test-helpers";

const broken = (n: number) => Array.from({ length: n }, (_, i) => ({ url: `https://a.com/${i}`, status: 404 }));

describe("scoreLinks", () => {
  it("scores a site with no broken links 100", () => {
    expect(scoreLinks(healthyInput())).toEqual({ score: 100, issues: [] });
  });

  it("has no score when nothing was checked", () => {
    expect(scoreLinks(healthyInput({ links: null })).score).toBeNull();
    expect(scoreLinks(healthyInput({ links: { checked: 0, broken: [] } })).score).toBeNull();
  });

  it("loses 20 points per broken link", () => {
    const result = scoreLinks(healthyInput({ links: { checked: 20, broken: broken(1) } }));
    expect(result.score).toBe(80);
    expect(result.issues[0]).toMatchObject({ code: "broken_links", severity: "medium", title: "A broken link" });
  });

  it("uses the broken share when it is worse", () => {
    expect(scoreLinks(healthyInput({ links: { checked: 2, broken: broken(1) } })).score).toBe(50);
  });

  it("is high severity at 3 broken links or a fifth of the sample", () => {
    expect(scoreLinks(healthyInput({ links: { checked: 20, broken: broken(3) } })).issues[0].severity).toBe("high");
    expect(scoreLinks(healthyInput({ links: { checked: 5, broken: broken(1) } })).issues[0].severity).toBe("high");
    expect(scoreLinks(healthyInput({ links: { checked: 20, broken: broken(6) } })).score).toBe(0);
  });

  it("keeps up to five examples as evidence", () => {
    const result = scoreLinks(healthyInput({ links: { checked: 20, broken: broken(8) } }));
    expect((result.issues[0].evidence?.broken as unknown[]).length).toBe(5);
  });
});
