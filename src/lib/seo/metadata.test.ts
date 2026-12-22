import { describe, expect, it } from "vitest";
import { absoluteUrl } from "./absolute-url";
import { pageMetadata } from "./metadata";

describe("pageMetadata", () => {
  const meta = pageMetadata({ title: "Pricing", description: "Plans and prices.", path: "/pricing" });

  it("sets an absolute canonical URL", () => {
    expect(meta.alternates?.canonical).toBe(absoluteUrl("/pricing"));
  });

  it("matches Open Graph to the page", () => {
    expect(meta.openGraph).toMatchObject({
      url: absoluteUrl("/pricing"),
      title: "Pricing",
      description: "Plans and prices.",
      siteName: "Scout",
    });
  });

  it("uses a large Twitter card", () => {
    expect(meta.twitter).toMatchObject({ card: "summary_large_image", title: "Pricing" });
  });

  it("keeps the title template unless told otherwise", () => {
    expect(meta.title).toBe("Pricing");
    expect(pageMetadata({ title: "Home", description: "d", path: "/", absoluteTitle: true }).title).toEqual({
      absolute: "Home",
    });
  });

  it("marks articles with their publish date", () => {
    const article = pageMetadata({
      title: "Post",
      description: "d",
      path: "/blog/post",
      type: "article",
      publishedTime: "2026-12-01",
    });
    expect(article.openGraph).toMatchObject({ type: "article", publishedTime: "2026-12-01" });
  });
});
