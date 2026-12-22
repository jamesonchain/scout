import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "Sample Scout reports";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return ogImage({
    eyebrow: "Sample reports",
    title: "Real reports on real local businesses",
    description: "Opportunity Scores, issues and redesign previews, exactly as prospects see them.",
  });
}
