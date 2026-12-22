import { describe, expect, it } from "vitest";
import { PLANS, getPlan } from "@/config/plans";
import { absoluteUrl } from "./absolute-url";
import {
  articleSchema,
  breadcrumbSchema,
  faqSchema,
  organizationSchema,
  planOffer,
  softwareApplicationSchema,
} from "./schema";

describe("softwareApplicationSchema", () => {
  const app = softwareApplicationSchema();
  const offers = app.offers as Record<string, unknown>[];

  it("lists one offer per plan with the configured price", () => {
    expect(offers).toHaveLength(PLANS.length);
    for (const plan of PLANS) {
      const offer = offers.find((o) => o.name === plan.name);
      expect(offer?.price).toBe((plan.priceCents / 100).toFixed(2));
      expect(offer?.priceCurrency).toBe("USD");
    }
  });

  it("never claims ratings or reviews", () => {
    expect(app).not.toHaveProperty("aggregateRating");
    expect(app).not.toHaveProperty("review");
  });
});

describe("planOffer", () => {
  it("marks subscriptions with their billing period", () => {
    expect(planOffer(getPlan("pro_monthly")).priceSpecification).toMatchObject({ billingDuration: "P1M", price: "49.00" });
    expect(planOffer(getPlan("pro_yearly")).priceSpecification).toMatchObject({ billingDuration: "P1Y", price: "390.00" });
  });

  it("leaves one time plans without a period", () => {
    expect(planOffer(getPlan("starter"))).not.toHaveProperty("priceSpecification");
    expect(planOffer(getPlan("starter")).price).toBe("29.00");
  });
});

describe("faqSchema", () => {
  it("maps questions and answers", () => {
    const faq = faqSchema([{ question: "Q?", answer: "A." }]);
    expect(faq.mainEntity).toEqual([{ "@type": "Question", name: "Q?", acceptedAnswer: { "@type": "Answer", text: "A." } }]);
  });
});

describe("breadcrumbSchema", () => {
  it("numbers items from one with absolute URLs", () => {
    const crumbs = breadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Blog", path: "/blog" },
    ]);
    expect(crumbs.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: "Blog", item: absoluteUrl("/blog") },
    ]);
  });
});

describe("articleSchema", () => {
  it("uses absolute URLs and falls back to the publish date", () => {
    const article = articleSchema({
      title: "T",
      description: "D",
      path: "/blog/t",
      publishedAt: "2026-12-01",
      author: "Scout",
    });
    expect(article.url).toBe(absoluteUrl("/blog/t"));
    expect(article.dateModified).toBe("2026-12-01");
  });
});

describe("organizationSchema", () => {
  it("points at the app URL", () => {
    expect(organizationSchema().url).toBe(absoluteUrl("/"));
  });
});
