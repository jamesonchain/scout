import "server-only";
import { cleanFontFamily, googleFontCssUrl, parseFontFaces } from "@/lib/google-fonts";
import type { FontWeight, ImageFont } from "./fonts";

const TIMEOUT_MS = 8_000;
const MAX_FONT_BYTES = 2 * 1024 * 1024;
const WEIGHTS: FontWeight[] = [600, 700];

const cache = new Map<string, Promise<ImageFont[]>>();

async function fetchFonts(family: string): Promise<ImageFont[]> {
  // A plain user agent makes Google Fonts serve TrueType, which Satori reads.
  const cssResponse = await fetch(googleFontCssUrl(family, WEIGHTS), {
    headers: { "user-agent": "Scout" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!cssResponse.ok) return [];
  const faces = parseFontFaces(await cssResponse.text()).filter((f) =>
    WEIGHTS.includes(f.weight as FontWeight),
  );

  const fonts = await Promise.all(
    faces.map(async (face): Promise<ImageFont | null> => {
      const response = await fetch(face.url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!response.ok) return null;
      const data = await response.arrayBuffer();
      if (data.byteLength > MAX_FONT_BYTES) return null;
      return { name: family, data, weight: face.weight as FontWeight, style: "normal" };
    }),
  );
  return fonts.filter((f): f is ImageFont => f !== null);
}

/**
 * The prospect's heading font from Google Fonts, in semibold and bold, so
 * the redesign preview feels like their brand. Returns null when the font
 * is a system font, is not on Google Fonts, or cannot be fetched; callers
 * then fall back to Geist. Free: Google Fonts has no usage cost.
 */
export async function loadBrandFont(rawFamily: string | null | undefined): Promise<ImageFont[] | null> {
  const family = rawFamily ? cleanFontFamily(rawFamily) : null;
  if (!family) return null;

  let pending = cache.get(family);
  if (!pending) {
    pending = fetchFonts(family).catch(() => []);
    cache.set(family, pending);
  }
  const fonts = await pending;
  return fonts.length > 0 ? fonts : null;
}
