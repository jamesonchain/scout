import type { BrandColor, ReportTheme } from "@/db/schema";
import {
  ensureContrastOnWhite,
  isNeutral,
  mix,
  normalizeHex,
  parseHex,
  readableTextOn,
  saturation,
  toHex,
  type Rgb,
} from "@/lib/color";

/** Used when a prospect's site has no usable brand color. */
export const DEFAULT_REPORT_PRIMARY = "#18181b";

type BrandSource = { colors: BrandColor[]; logoUrl: string | null; iconUrl?: string | null } | null;

/**
 * Picks the report theme from a brand kit: the color the site marks as
 * primary, else its most saturated non-neutral color, else zinc. Prefers the
 * full logo over the icon.
 */
export function themeFromBrandKit(brand: BrandSource): ReportTheme {
  const candidates = (brand?.colors ?? [])
    .map((color) => ({ color, rgb: parseHex(color.hex) }))
    .filter((c): c is { color: BrandColor; rgb: Rgb } => c.rgb !== null && !isNeutral(c.rgb));

  const primary =
    candidates.find((c) => c.color.role === "primary") ??
    [...candidates].sort((a, b) => saturation(b.rgb) - saturation(a.rgb))[0];
  const accent = candidates.find((c) => c !== primary && c.color.role === "accent");

  const logoUrl = brand?.logoUrl ?? brand?.iconUrl ?? undefined;
  return {
    primary: primary ? toHex(primary.rgb) : DEFAULT_REPORT_PRIMARY,
    ...(accent ? { accent: toHex(accent.rgb) } : {}),
    ...(logoUrl ? { logoUrl } : {}),
  };
}

export type ResolvedTheme = {
  /** Brand color safe for text and buttons on white (AA). */
  primary: string;
  /** Text color on a primary background. */
  onPrimary: string;
  /** Very light wash of the brand color for section backgrounds. */
  tint: string;
  /** Hairline border tinted toward the brand. */
  border: string;
  logoUrl: string | null;
};

/** Expands a stored theme into the colors the report page renders with. */
export function resolveReportTheme(theme: ReportTheme | null | undefined): ResolvedTheme {
  const base = parseHex(normalizeHex(theme?.primary ?? "") ?? DEFAULT_REPORT_PRIMARY)!;
  const primary = ensureContrastOnWhite(base);
  const white = { r: 255, g: 255, b: 255 };
  return {
    primary: toHex(primary),
    onPrimary: readableTextOn(primary),
    tint: toHex(mix(base, white, 0.94)),
    border: toHex(mix(base, white, 0.82)),
    logoUrl: theme?.logoUrl ?? null,
  };
}
