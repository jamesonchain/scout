import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "Scout privacy policy";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return ogImage({
    eyebrow: "Privacy policy",
    title: "What Scout collects, why, and who it shares it with",
    description: "Plain English, with the details that matter.",
  });
}
