/** Contacts Scout found are reused by every workspace for this long, like scans. */
export const CONTACTS_TTL_MS = 14 * 24 * 60 * 60 * 1000;
/** A search that found no email or phone is tried again sooner: listings and sites change. */
export const NO_DIRECT_CONTACT_TTL_MS = 3 * 24 * 60 * 60 * 1000;
/**
 * When the contact search last got better (Maps listings matched under the
 * name Google uses; a social page no longer ends the search). Searches
 * before this that found no email or phone are looked at again.
 */
export const CONTACT_RULES_AT = Date.parse("2026-12-25T21:00:00Z");

/**
 * Whether a business's last contact search still stands. One that found an
 * email or phone lasts 14 days; one that didn't lasts 3, and never from
 * before the current rules, so an empty result is never served for long.
 */
export function contactsChecked(enrichedAt: Date | string | null, hasDirectContact: boolean, now: Date = new Date()): boolean {
  if (!enrichedAt) return false;
  const at = new Date(enrichedAt).getTime();
  const age = now.getTime() - at;
  if (hasDirectContact) return age < CONTACTS_TTL_MS;
  return at >= CONTACT_RULES_AT && age < NO_DIRECT_CONTACT_TTL_MS;
}
