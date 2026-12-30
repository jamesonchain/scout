import { describe, expect, it } from "vitest";
import { parseRobots } from "./robots";

describe("parseRobots", () => {
  it("follows the * group, longest rule first, with wildcards and $", () => {
    const robots = parseRobots(`User-agent: *
Disallow: /s/search
Disallow: /s/cart/
Disallow: /product/*/*/leave-review
Allow: /s/cart/public
Disallow: /*.pdf$
Crawl-delay: 5

User-agent: Googlebot
Disallow:`);
    expect(robots.allows("/s/order")).toBe(true);
    expect(robots.allows("/s/search?q=cake")).toBe(false);
    expect(robots.allows("/s/cart/items")).toBe(false);
    expect(robots.allows("/s/cart/public")).toBe(true);
    expect(robots.allows("/product/a/b/leave-review")).toBe(false);
    expect(robots.allows("/menu.pdf")).toBe(false);
    expect(robots.allows("/menu.pdf?v=2")).toBe(true);
    expect(robots.crawlDelay).toBe(5);
  });

  it("uses Scout's own group when there is one, and allows everything when nothing applies", () => {
    expect(parseRobots("User-agent: ScoutScan\nDisallow: /\n\nUser-agent: *\nDisallow:").allows("/contact")).toBe(false);
    expect(parseRobots("User-agent: Googlebot\nDisallow: /").allows("/contact")).toBe(true);
    expect(parseRobots("").allows("/contact")).toBe(true);
    expect(parseRobots("User-agent: *\nDisallow: /").allows("/contact")).toBe(false);
  });
});
