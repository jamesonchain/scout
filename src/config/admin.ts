import type { CostProvider } from "@/db/schema/usage-costs";

/**
 * Start of the contest window the profit report covers by default:
 * 20 December 2026, 00:00 UTC. Every admin total runs from here to now
 * unless another range is picked.
 */
export const PROFIT_WINDOW_START = "2026-12-20";

/** Kinds of cost paid outside the app, entered by hand in /admin. */
export const MANUAL_COST_CATEGORIES = ["ads", "marketing", "tools", "hosting", "other"] as const;
export type ManualCostCategory = (typeof MANUAL_COST_CATEGORIES)[number];

export const MANUAL_COST_LABELS: Record<ManualCostCategory, string> = {
  ads: "Ads",
  marketing: "Marketing",
  tools: "Tools and subscriptions",
  hosting: "Hosting and infrastructure",
  other: "Other",
};

/** How each in-app API provider is named in the profit report. */
export const API_COST_LABELS: Record<CostProvider, string> = {
  context_dev: "Context.dev",
  ai: "AI (Gemini)",
  pagespeed: "PageSpeed Insights",
  resend: "Resend",
  r2: "Cloudflare R2",
  overpass: "OpenStreetMap Overpass",
  google_places: "Google Places",
};
