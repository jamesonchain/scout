import { describe, expect, it } from "vitest";
import { pageLabelFor } from "./page-labels";

describe("pageLabelFor", () => {
  it("names fixed pages, ignoring the query and trailing slash", () => {
    expect(pageLabelFor("/leads?q=dental")).toBe("Leads");
    expect(pageLabelFor("/overview/")).toBe("Dashboard");
    expect(pageLabelFor("/")).toBe("Home");
    expect(pageLabelFor("/searches/new")).toBe("New search");
  });

  it("names pages by what they show", () => {
    expect(pageLabelFor("/leads/lead_123")).toBe("lead");
    expect(pageLabelFor("/searches/srch_1")).toBe("search");
    expect(pageLabelFor("/r/toothbar-x#issues")).toBe("report");
  });

  it("has no name for unknown pages", () => {
    expect(pageLabelFor("/onboarding")).toBeNull();
    expect(pageLabelFor("/leads/a/b")).toBeNull();
  });
});
