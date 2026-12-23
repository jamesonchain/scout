import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "Scout: find local businesses with weak websites and win them as clients";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  // The brand tagline, as on the share card in ./brand.
  return ogImage({ title: "Find clients who need you." });
}
