import { describe, expect, it } from "vitest";
import { EL_PADRINO, NO_WEBSITE_LEAD } from "@/lib/scores/__fixtures__/score-cases";
import { opportunityLabel, WARM_LEAD_SCORE } from "@/lib/score";
import { websiteNeed } from "@/lib/scores/website-health";
import {
  bestReach,
  leadOpportunity,
  leadSiteNeed,
  NO_WEBSITE_NEED,
  type OpportunityInput,
  opportunityParts,
  ratingStrength,
  reviewStrength,
} from "./opportunity";

const lead = (overrides: Partial<OpportunityInput>): OpportunityInput => ({
  siteNeed: 60,
  rating: 4.5,
  reviewCount: 80,
  reach: "email",
  ...overrides,
});

describe("leadOpportunity", () => {
  it("scores 100 only for a failing site at a busy, top rated business with a person's email", () => {
    expect(leadOpportunity({ siteNeed: 100, rating: 5, reviewCount: 400, reach: "named_email" })).toBe(100);
    expect(leadOpportunity({ siteNeed: 100, rating: 5, reviewCount: 400, reach: "email" })).toBeLessThan(100);
    expect(leadOpportunity({ siteNeed: NO_WEBSITE_NEED, rating: 5, reviewCount: 400, reach: "named_email" })).toBeLessThan(100);
  });

  it("spreads businesses with no website by how established and reachable they are", () => {
    const quiet = leadOpportunity({ siteNeed: NO_WEBSITE_NEED, rating: null, reviewCount: 0, reach: "phone" });
    const busy = leadOpportunity({ siteNeed: NO_WEBSITE_NEED, rating: 4.6, reviewCount: 120, reach: "named_email" });
    expect(quiet).toBe(68);
    expect(busy).toBe(91);
  });

  it("puts an email ahead of a phone alone", () => {
    expect(leadOpportunity(lead({ reach: "email" }))).toBeGreaterThan(leadOpportunity(lead({ reach: "phone" })));
    expect(leadOpportunity(lead({ reach: "named_email" }))).toBeGreaterThan(leadOpportunity(lead({ reach: "email" })));
  });

  it("rises with a weaker site, more reviews and a better rating", () => {
    expect(leadOpportunity(lead({ siteNeed: 80 }))).toBeGreaterThan(leadOpportunity(lead({ siteNeed: 50 })));
    expect(leadOpportunity(lead({ reviewCount: 250 }))).toBeGreaterThan(leadOpportunity(lead({ reviewCount: 5 })));
    expect(leadOpportunity(lead({ rating: 4.8 }))).toBeGreaterThan(leadOpportunity(lead({ rating: 3.4 })));
  });

  it("adds up its parts exactly", () => {
    const parts = opportunityParts(lead({}));
    expect(parts.site + parts.business + parts.reach).toBe(parts.total);
    expect(parts).toEqual({ site: 36, business: 19, reach: 13, total: 68 });
  });

  it("keeps a typical batch of leads spread out, with none at 100", () => {
    const scores = [
      { siteNeed: NO_WEBSITE_NEED, rating: null, reviewCount: null, reach: "phone" as const },
      { siteNeed: NO_WEBSITE_NEED, rating: 4.9, reviewCount: 12, reach: "phone" as const },
      { siteNeed: NO_WEBSITE_NEED, rating: 4.4, reviewCount: 64, reach: "email" as const },
      { siteNeed: 81, rating: 4.7, reviewCount: 212, reach: "named_email" as const },
      { siteNeed: 66, rating: 4.1, reviewCount: 30, reach: "email" as const },
      { siteNeed: 45, rating: 4.8, reviewCount: 500, reach: "phone" as const },
      { siteNeed: 30, rating: 3.9, reviewCount: 9, reach: "none" as const },
    ].map(leadOpportunity);
    expect(new Set(scores).size).toBe(scores.length);
    expect(Math.max(...scores)).toBeLessThan(100);
    expect(Math.max(...scores) - Math.min(...scores)).toBeGreaterThan(40);
  });
});

describe("business strength", () => {
  it("counts the first reviews most and treats unknown as a little", () => {
    expect(reviewStrength(0)).toBe(0);
    expect(reviewStrength(300)).toBe(1);
    expect(reviewStrength(1000)).toBe(1);
    expect(reviewStrength(30)).toBeGreaterThan(0.5);
    expect(reviewStrength(null)).toBe(0.25);
  });

  it("trusts a rating only as far as its reviews back it", () => {
    expect(ratingStrength(5, 100)).toBe(1);
    expect(ratingStrength(3, 100)).toBe(0);
    expect(ratingStrength(5, 2)).toBeCloseTo(0.55);
    expect(ratingStrength(null, 50)).toBe(0.5);
  });
});

describe("bestReach", () => {
  const none = { email: null, phone: null, contacts: [], hasSocial: false };

  it("ranks a person's email over a shared inbox over a phone", () => {
    expect(bestReach({ ...none, contacts: [{ kind: "email", emailKind: "named" }] })).toBe("named_email");
    expect(bestReach({ ...none, contacts: [{ kind: "email", emailKind: "role" }], phone: "+1 512 555 0100" })).toBe("email");
    expect(bestReach({ ...none, email: "info@acme.test" })).toBe("email");
    expect(bestReach({ ...none, phone: "+1 512 555 0100" })).toBe("phone");
    expect(bestReach({ ...none, contacts: [{ kind: "whatsapp" }] })).toBe("phone");
  });

  it("falls back to a form, then social pages, then nothing", () => {
    expect(bestReach({ ...none, contacts: [{ kind: "form" }], hasSocial: true })).toBe("form");
    expect(bestReach({ ...none, hasSocial: true })).toBe("social");
    expect(bestReach(none)).toBe("none");
  });

  it("ignores emails whose domain takes no mail", () => {
    expect(bestReach({ ...none, phone: "020 7946 0018", contacts: [{ kind: "email", emailKind: "named", mxValid: false }] })).toBe("phone");
  });
});

describe("leadSiteNeed", () => {
  it("comes from website health: El Padrino's 85 health is 32 need", () => {
    expect(leadSiteNeed({ hasWebsite: true, categoryScores: EL_PADRINO.categoryScores })).toBe(EL_PADRINO.websiteNeed);
  });

  it("is near the most there is without a website, and unknown before a scan", () => {
    expect(leadSiteNeed({ hasWebsite: false, categoryScores: NO_WEBSITE_LEAD.categoryScores })).toBe(NO_WEBSITE_NEED);
    expect(leadSiteNeed({ hasWebsite: true, categoryScores: null })).toBeNull();
  });
});

describe("health and opportunity never contradict", () => {
  it("never calls a site with low health a low priority lead, whatever its reviews and reach", () => {
    for (let health = 0; health < 50; health++) {
      const score = leadOpportunity({ siteNeed: websiteNeed(health), rating: null, reviewCount: 0, reach: "none" });
      expect(score, `health ${health}`).toBeGreaterThanOrEqual(WARM_LEAD_SCORE);
      expect(opportunityLabel(score)).not.toBe("Low priority");
    }
  });
});
