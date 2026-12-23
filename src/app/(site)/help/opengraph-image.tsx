import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "Scout help center";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return ogImage({
    eyebrow: "Help center",
    title: "Guides for finding, auditing and pitching local businesses",
    description: "How Scout works, and how to use it well.",
  });
}
