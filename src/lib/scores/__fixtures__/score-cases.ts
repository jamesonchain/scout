import type { CategoryScores } from "@/db/schema";

/**
 * El Padrino (elpadrino.ng), the production lead whose page said "Website
 * score 32" while its PDF said "85 Website health". Its stored bars.
 */
export const EL_PADRINO = {
  name: "El Padrino",
  domain: "elpadrino.ng",
  city: "Lagos",
  categoryScores: {
    speed: 99,
    mobile: 100,
    seo: 100,
    conversion: 25,
    design: 100,
    trust: 70,
    accessibility: 100,
    security: 100,
  } satisfies CategoryScores,
  /** What every surface must show. */
  health: 85,
  /** The website part of the Opportunity Score: 100 × (1 − 0.85)^0.6. */
  websiteNeed: 32,
} as const;

/** A business with no website: no health number anywhere, an Opportunity Score still. */
export const NO_WEBSITE_LEAD = {
  name: "Mama Put Kitchen",
  domain: null,
  city: "Lagos",
  categoryScores: null,
  health: null,
} as const;
