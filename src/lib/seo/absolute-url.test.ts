import { describe, expect, it } from "vitest";
import { absoluteUrl } from "./absolute-url";

describe("absoluteUrl", () => {
  it("joins a path onto the app URL", () => {
    expect(absoluteUrl("/pricing", "https://scout.example")).toBe("https://scout.example/pricing");
  });

  it("drops the trailing slash on the home page", () => {
    expect(absoluteUrl("/", "https://scout.example")).toBe("https://scout.example");
    expect(absoluteUrl(undefined, "https://scout.example/")).toBe("https://scout.example");
  });

  it("keeps nested paths and query strings", () => {
    expect(absoluteUrl("/blog/first-post?ref=x", "https://scout.example")).toBe(
      "https://scout.example/blog/first-post?ref=x",
    );
  });

  it("handles a base with a trailing slash", () => {
    expect(absoluteUrl("/terms", "https://scout.example/")).toBe("https://scout.example/terms");
  });

  it("defaults to NEXT_PUBLIC_APP_URL", () => {
    expect(absoluteUrl("/x")).toMatch(/^https?:\/\/.+\/x$/);
  });
});
