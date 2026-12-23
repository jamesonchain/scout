import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "Scout features";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return ogImage({
    eyebrow: "Features",
    title: "Find, audit, pitch and close in one place",
    description: "Lead search, website audits, branded reports, redesign previews, drafted emails, a pipeline and proposals.",
  });
}
