import { newSlug } from "@/lib/id";
import { slugify } from "@/lib/slug";

/**
 * Public report slug: the business name for a readable link, plus 12 random
 * characters so links cannot be guessed, e.g. "rileys-roofing-4f9KxQ2mZ8pL".
 */
export function reportSlug(businessName: string): string {
  return `${slugify(businessName, { maxLength: 32, fallback: "report" })}-${newSlug(12)}`;
}

/** Slugs this app could have issued; anything else is a 404 without a query. */
export function isReportSlug(value: string): boolean {
  return /^[a-z0-9-]{1,32}-[0-9A-Za-z]{12}$/.test(value);
}
