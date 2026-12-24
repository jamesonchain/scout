import { BRAND_KIT_MAX_AGE_DAYS, DAY_MS } from "@/config/scan";

/**
 * Whether a lead page should look up the business's brand kit: it has a
 * website, and no kit was looked up in the last BRAND_KIT_MAX_AGE_DAYS.
 * A kit saved empty (the brand API knew nothing) counts as looked up, so
 * a page view never pays twice for the same answer.
 */
export function needsBrandKit(input: { hasWebsite: boolean; kitUpdatedAt: Date | null }, now: Date = new Date()): boolean {
  if (!input.hasWebsite) return false;
  if (!input.kitUpdatedAt) return true;
  return now.getTime() - input.kitUpdatedAt.getTime() > BRAND_KIT_MAX_AGE_DAYS * DAY_MS;
}

/** Whether a saved kit has anything worth showing: a logo, colors or fonts. */
export function brandKitHasContent(kit: { logoUrl: string | null; iconUrl: string | null; colors: unknown[]; fonts: unknown[] }): boolean {
  return Boolean(kit.logoUrl || kit.iconUrl || kit.colors.length > 0 || kit.fonts.length > 0);
}
