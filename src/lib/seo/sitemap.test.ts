import { describe, expect, it } from "vitest";
import { siteConfig } from "@/config/site";
import { POSTS } from "@/content/blog/posts";
import { SAMPLES } from "@/content/samples";
import { sitemapEntries } from "./sitemap";

describe("sitemapEntries", () => {
  const entries = sitemapEntries();
  const urls = entries.map((e) => e.url);

  it("uses absolute urls on the app url", () => {
    for (const url of urls) expect(url.startsWith(siteConfig.url)).toBe(true);
  });

  it("has no duplicates", () => {
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("lists every marketing page, sample and post", () => {
    for (const path of ["/pricing", "/features", "/examples", "/blog", "/changelog", "/help", "/privacy", "/terms", "/refund-policy", "/acceptable-use"]) {
      expect(urls).toContain(`${siteConfig.url}${path}`);
    }
    for (const audience of ["web-designers", "seo-freelancers", "agencies"]) {
      expect(urls).toContain(`${siteConfig.url}/for/${audience}`);
    }
    for (const sample of SAMPLES) expect(urls).toContain(`${siteConfig.url}/examples/${sample.slug}`);
    for (const post of POSTS) expect(urls).toContain(`${siteConfig.url}/blog/${post.slug}`);
  });

  it("leaves private paths out", () => {
    for (const url of urls) expect(url).not.toMatch(/\/(r|p|api|invite|login|overview|settings)(\/|$)/);
  });
});
