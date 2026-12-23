import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "The Scout blog";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return ogImage({
    eyebrow: "Blog",
    title: "Guides for winning local web clients",
    description: "Finding leads, auditing sites and writing cold emails that get replies.",
  });
}
