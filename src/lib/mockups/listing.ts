/** The listing's opening hours, one line a day or rule, as discovery kept them. Null when the listing has none. */
export function listingHours(raw: unknown): string[] | null {
  const hours = (raw as { hours?: unknown } | null)?.hours;
  if (!Array.isArray(hours)) return null;
  const lines = hours.filter((line): line is string => typeof line === "string" && line.trim().length > 0).slice(0, 14);
  return lines.length > 0 ? lines : null;
}

/** The listing's own photo (an https URL). Null when it has none. */
export function listingPhoto(raw: unknown): string | null {
  const photo = (raw as { photo?: unknown } | null)?.photo;
  return typeof photo === "string" && /^https:\/\//.test(photo) ? photo : null;
}

/** Where a listing's rating comes from, as a page says it. */
export function ratingSource(source: string | null): string | null {
  return source === "context_dev" || source === "google_places" ? "Google" : null;
}
