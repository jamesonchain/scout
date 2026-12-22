import { describe, expect, it } from "vitest";
import { isActiveLink } from "./nav-links";

describe("isActiveLink", () => {
  it("matches the page and pages below it", () => {
    expect(isActiveLink("/blog", "/blog")).toBe(true);
    expect(isActiveLink("/blog/first-post", "/blog")).toBe(true);
  });

  it("does not match lookalike paths", () => {
    expect(isActiveLink("/blogging", "/blog")).toBe(false);
  });

  it("only matches home on home", () => {
    expect(isActiveLink("/", "/")).toBe(true);
    expect(isActiveLink("/pricing", "/")).toBe(false);
  });
});
