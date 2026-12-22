/**
 * Turns any text into a URL slug: lowercase ASCII letters, digits and single
 * hyphens. Accents are stripped ("Café" → "cafe"). Never returns an empty
 * string; falls back to the given fallback.
 */
export function slugify(input: string, { maxLength = 40, fallback = "workspace" } = {}): string {
  const slug = input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/g, "");
  return slug || fallback;
}
