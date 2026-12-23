import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "Scout terms of service";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return ogImage({
    eyebrow: "Terms of service",
    title: "The terms for using Scout",
    description: "Accounts, credits, plans, acceptable use and your responsibilities when you email businesses.",
  });
}
