import { CHANGELOG } from "@/content/changelog";
import { formatPostDate } from "@/lib/blog";
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "Scout changelog";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  const latest = CHANGELOG[0]!;
  return ogImage({
    eyebrow: "Changelog",
    title: latest.title,
    description: `Latest release, ${formatPostDate(latest.date)}. ${latest.summary}`,
  });
}
