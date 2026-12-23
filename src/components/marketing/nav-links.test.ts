import { describe, expect, it } from "vitest";
import { isActiveLink, linkState, navHref, trackedSections } from "./nav-links";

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

describe("navHref", () => {
  const features = { label: "Features", href: "/features", section: "features" };
  const blog = { label: "Blog", href: "/blog" };

  it("jumps to the section on the home page", () => {
    expect(navHref(features, "/")).toBe("#features");
  });

  it("opens the page everywhere else", () => {
    expect(navHref(features, "/pricing")).toBe("/features");
    expect(navHref(blog, "/")).toBe("/blog");
  });
});

describe("trackedSections", () => {
  const links = [
    { label: "Features", href: "/features", section: "features" },
    { label: "Blog", href: "/blog" },
    { label: "Pricing", href: "/pricing", section: "pricing" },
  ];

  it("follows section links on the home page only", () => {
    expect(trackedSections(links, "/")).toEqual(["features", "pricing"]);
    expect(trackedSections(links, "/blog")).toEqual([]);
  });
});

describe("linkState", () => {
  const home = { label: "Home", href: "/" };
  const features = { label: "Features", href: "/features", section: "features" };
  const blog = { label: "Blog", href: "/blog" };

  it("marks Home on the home page until a section is being read", () => {
    expect(linkState(home, "/", null)).toBe("page");
    expect(linkState(home, "/", "features")).toBeUndefined();
    expect(linkState(features, "/", "features")).toBe("location");
  });

  it("marks the page everywhere else, never Home", () => {
    expect(linkState(home, "/blog", null)).toBeUndefined();
    expect(linkState(blog, "/blog/first-post", null)).toBe("page");
    expect(linkState(features, "/features", null)).toBe("page");
  });
});
