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
});
