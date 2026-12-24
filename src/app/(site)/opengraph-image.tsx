import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "Scout: website audits and branded reports that win you clients";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  // The brand tagline, as on the share card in ./brand.
  return ogImage({ title: "Find clients who need you." });
}
