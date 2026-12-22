import type { CategoryResult, IssueDraft, ScanInput } from "../types";
import { penaltyScore } from "./weights";

/** Social proof a first-time visitor looks for: reviews, testimonials, real profiles. */
export function scoreTrust({ html }: ScanInput): CategoryResult {
  if (!html) return { score: null, issues: [] };
  const issues: IssueDraft[] = [];
  const hasReviews = html.reviews.widgets.length > 0 || html.reviews.hasTestimonials || html.hasAggregateRating;

  if (!hasReviews) {
    issues.push({
      code: "no_reviews",
      category: "trust",
      severity: "high",
      title: "No reviews or testimonials",
      description: "The site shows no customer reviews or testimonials, which is the first thing most people check before calling a local business.",
      fix: "Show recent Google reviews on the home page, with a few named testimonials near the contact form.",
    });
  } else if (!html.hasAggregateRating) {
    issues.push({
      code: "no_review_stars_in_search",
      category: "trust",
      severity: "low",
      title: "Review stars missing from Google",
      description: "The site has reviews, but does not mark them up so Google can show star ratings in search results.",
      fix: "Add review structured data (AggregateRating) for the reviews already on the site.",
    });
  }
  if (html.socials.length === 0) {
    issues.push({
      code: "no_social_links",
      category: "trust",
      severity: "low",
      title: "No social profiles linked",
      description: "The site does not link to any social profiles, which visitors use to check that a business is active.",
      fix: "Link to active profiles such as Facebook, Instagram or Google Business in the footer.",
    });
  }
  return { score: penaltyScore(issues), issues };
}
