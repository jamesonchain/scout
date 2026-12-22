/**
 * Shortens text to at most `max` characters, cutting at the last word
 * boundary and dropping trailing punctuation so it still reads cleanly.
 * No ellipsis: clipped copy is used in headlines and buttons.
 */
export function clipText(text: string, max: number): string {
  const clean = text.trim().replace(/\s+/g, " ");
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max + 1);
  const lastSpace = cut.lastIndexOf(" ");
  const base = lastSpace > max * 0.5 ? cut.slice(0, lastSpace) : clean.slice(0, max);
  return base.replace(/[\s,;:–—-]+$/, "");
}
