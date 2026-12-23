import { getPlan } from "@/config/plans";
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "Scout: find local businesses with weak websites and win them as clients";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return ogImage({
    eyebrow: "For freelancers and small agencies",
    title: "Find local businesses with weak websites. Pitch them a better one.",
    description: `Audits, branded reports, redesign previews and drafted emails. ${getPlan("trial").credits} free leads, no card.`,
  });
}
