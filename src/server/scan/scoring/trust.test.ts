import { describe, expect, it } from "vitest";
import { scoreTrust } from "./trust";
import { healthyInput, healthySignals } from "./test-helpers";

const noReviews = { reviews: { widgets: [], hasTestimonials: false }, hasAggregateRating: false };
const withHtml = (overrides: Parameters<typeof healthySignals>[0]) => scoreTrust(healthyInput({ html: healthySignals(overrides) }));

describe("scoreTrust", () => {
  it("scores a site with reviews and socials 100", () => {
    expect(scoreTrust(healthyInput())).toEqual({ score: 100, issues: [] });
  });

  it("has no score without HTML", () => {
    expect(scoreTrust(healthyInput({ html: null })).score).toBeNull();
  });

  it("flags a site with no social proof", () => {
    expect(withHtml(noReviews)).toMatchObject({ score: 70, issues: [{ code: "no_reviews", severity: "high" }] });
  });

  it("counts any one of widgets, testimonials or rating markup as reviews", () => {
    expect(withHtml({ ...noReviews, reviews: { widgets: ["Birdeye"], hasTestimonials: false } }).issues[0].code).toBe(
      "no_review_stars_in_search",
    );
    expect(withHtml({ ...noReviews, reviews: { widgets: [], hasTestimonials: true } }).issues[0].code).toBe(
      "no_review_stars_in_search",
    );
    expect(withHtml({ ...noReviews, hasAggregateRating: true }).issues).toEqual([]);
  });

  it("flags missing social links", () => {
    expect(withHtml({ socials: [] }).issues).toMatchObject([{ code: "no_social_links", severity: "low" }]);
  });

  it("flags a listing with no or few reviews", () => {
    const none = scoreTrust(healthyInput({ listing: { rating: null, reviewCount: 0 } }));
    expect(none.issues.map((i) => [i.code, i.severity])).toEqual([["few_listing_reviews", "medium"]]);
    const few = scoreTrust(healthyInput({ listing: { rating: 4.8, reviewCount: 3 } }));
    expect(few.issues[0]?.description).toContain("only 3 reviews");
    expect(few.issues[0]?.severity).toBe("low");
  });

  it("leaves well reviewed and unknown listings alone", () => {
    expect(scoreTrust(healthyInput({ listing: { rating: 4.6, reviewCount: 120 } })).score).toBe(100);
    expect(scoreTrust(healthyInput({ listing: { rating: null, reviewCount: null } })).score).toBe(100);
    expect(scoreTrust(healthyInput()).score).toBe(100);
  });
});
