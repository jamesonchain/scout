export type Rgb = { r: number; g: number; b: number };

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Parses #rgb or #rrggbb (with or without #); null when invalid. */
export function parseHex(value: string): Rgb | null {
  const match = HEX.exec(value.trim());
  if (!match) return null;
  let hex = match[1];
  if (hex.length === 3) hex = [...hex].map((c) => c + c).join("");
  const n = Number.parseInt(hex, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/** Normalises a color to lowercase #rrggbb; null when invalid. */
export function normalizeHex(value: string): string | null {
  const rgb = parseHex(value);
  return rgb ? toHex(rgb) : null;
}

export function toHex({ r, g, b }: Rgb): string {
  return `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
}

/** WCAG relative luminance, 0 (black) to 1 (white). */
export function luminance({ r, g, b }: Rgb): number {
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG contrast ratio between two colors, 1 to 21. */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** HSL saturation, 0 to 1. */
export function saturation({ r, g, b }: Rgb): number {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const l = (max + min) / 2;
  if (max === min) return 0;
  return l > 0.5 ? (max - min) / (2 - max - min) : (max - min) / (max + min);
}

/** Greys, near white and near black: colors that cannot carry a brand. */
export function isNeutral(rgb: Rgb): boolean {
  const l = luminance(rgb);
  return saturation(rgb) < 0.15 || l > 0.92 || l < 0.008;
}

const WHITE: Rgb = { r: 255, g: 255, b: 255 };
const BLACK: Rgb = { r: 9, g: 9, b: 11 };

/** White or near-black, whichever reads better on the background. */
export function readableTextOn(background: Rgb): string {
  return contrastRatio(background, WHITE) >= contrastRatio(background, BLACK) ? "#ffffff" : "#09090b";
}

/** Mixes `color` toward `target` by `amount` (0 to 1). */
export function mix(color: Rgb, target: Rgb, amount: number): Rgb {
  return {
    r: color.r + (target.r - color.r) * amount,
    g: color.g + (target.g - color.g) * amount,
    b: color.b + (target.b - color.b) * amount,
  };
}

/**
 * Darkens a color until it reaches `minRatio` contrast against white, so a
 * pale brand color can still be used for text and buttons on a light page.
 */
export function ensureContrastOnWhite(rgb: Rgb, minRatio = 4.5): Rgb {
  let current = rgb;
  for (let i = 0; i < 20 && contrastRatio(current, WHITE) < minRatio; i++) {
    current = mix(current, { r: 0, g: 0, b: 0 }, 0.1);
  }
  return current;
}
