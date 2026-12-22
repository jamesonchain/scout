/** Font family names Google Fonts could serve: letters, digits, spaces. */
const FAMILY = /^[A-Za-z0-9][A-Za-z0-9 ]{0,60}$/;

/** Generic and system names a brand kit may report that are not web fonts. */
const NOT_WEB_FONTS = new Set([
  "arial",
  "helvetica",
  "helvetica neue",
  "times",
  "times new roman",
  "georgia",
  "verdana",
  "tahoma",
  "segoe ui",
  "system-ui",
  "sans-serif",
  "serif",
  "monospace",
  "inherit",
  "initial",
]);

/** Cleans a family name from a brand kit; null when it is not worth fetching. */
export function cleanFontFamily(raw: string): string | null {
  const name = raw.split(",")[0].replace(/["']/g, "").trim().replace(/\s+/g, " ");
  if (!FAMILY.test(name) || NOT_WEB_FONTS.has(name.toLowerCase())) return null;
  return name;
}

/** Google Fonts CSS URL for a family in the given weights. */
export function googleFontCssUrl(family: string, weights: number[]): string {
  const sorted = [...new Set(weights)].sort((a, b) => a - b).join(";");
  return `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, "+")}:wght@${sorted}&display=swap`;
}

export type FontFace = { weight: number; url: string };

/**
 * Reads TrueType sources out of Google Fonts CSS. Only truetype and
 * opentype are kept: image renderers cannot read woff2.
 */
export function parseFontFaces(css: string): FontFace[] {
  const faces: FontFace[] = [];
  for (const block of css.split("@font-face").slice(1)) {
    const weight = /font-weight:\s*(\d+)/.exec(block);
    const src = /src:\s*url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)\s*format\(['"](truetype|opentype)['"]\)/.exec(block);
    if (weight && src) faces.push({ weight: Number(weight[1]), url: src[1] });
  }
  return faces;
}
