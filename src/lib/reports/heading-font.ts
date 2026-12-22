import type { BrandFont } from "@/db/schema";

/** The brand font used for headings: one marked for headings or titles, else the first listed. */
export function pickHeadingFont(fonts: BrandFont[] | null | undefined): string | null {
  if (!fonts?.length) return null;
  const heading = fonts.find((f) => /head|title|h1|display/i.test(f.usage ?? ""));
  return (heading ?? fonts[0]).name || null;
}
