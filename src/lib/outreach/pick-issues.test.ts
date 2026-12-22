import { describe, expect, it } from "vitest";
import { pickPitchIssues, type PitchIssue } from "./pick-issues";

const issue = (over: Partial<PitchIssue> & Pick<PitchIssue, "code">): PitchIssue => ({
  category: "speed",
  severity: "medium",
  title: over.code,
  description: "",
  fix: "",
  ...over,
});

describe("pickPitchIssues", () => {
  it("puts the most severe issues first", () => {
    const picked = pickPitchIssues(
      [
        issue({ code: "a", severity: "medium", category: "seo" }),
        issue({ code: "b", severity: "critical", category: "speed" }),
        issue({ code: "c", severity: "high", category: "mobile" }),
      ],
      null,
    );
    expect(picked.map((i) => i.code)).toEqual(["b", "c", "a"]);
  });

  it("prefers issues the sender's service fixes at the same severity", () => {
    const picked = pickPitchIssues(
      [
        issue({ code: "speed", severity: "high", category: "speed" }),
        issue({ code: "design", severity: "high", category: "design" }),
      ],
      "web_design",
      1,
    );
    expect(picked.map((i) => i.code)).toEqual(["design"]);
  });

  it("covers different categories before repeating one", () => {
    const picked = pickPitchIssues(
      [
        issue({ code: "s1", severity: "critical", category: "speed" }),
        issue({ code: "s2", severity: "critical", category: "speed" }),
        issue({ code: "m1", severity: "high", category: "mobile" }),
      ],
      null,
      2,
    );
    expect(picked.map((i) => i.code)).toEqual(["s1", "m1"]);
  });

  it("fills from repeated categories when there are not enough distinct ones", () => {
    const picked = pickPitchIssues(
      [
        issue({ code: "s1", severity: "critical", category: "speed" }),
        issue({ code: "s2", severity: "high", category: "speed" }),
      ],
      null,
      3,
    );
    expect(picked.map((i) => i.code)).toEqual(["s1", "s2"]);
  });

  it("skips low severity issues while serious ones exist", () => {
    const picked = pickPitchIssues(
      [issue({ code: "low", severity: "low", category: "seo" }), issue({ code: "high", severity: "high" })],
      null,
    );
    expect(picked.map((i) => i.code)).toEqual(["high"]);
  });

  it("falls back to low severity issues when nothing else was found", () => {
    const picked = pickPitchIssues([issue({ code: "low", severity: "low" })], "seo");
    expect(picked.map((i) => i.code)).toEqual(["low"]);
  });

  it("returns nothing for a clean site", () => {
    expect(pickPitchIssues([], "seo")).toEqual([]);
  });

  it("does not reorder the input array", () => {
    const input = [issue({ code: "a", severity: "low" }), issue({ code: "b", severity: "critical" })];
    pickPitchIssues(input, null);
    expect(input.map((i) => i.code)).toEqual(["a", "b"]);
  });
});
