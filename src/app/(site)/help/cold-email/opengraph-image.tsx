import { getHelpArticle } from "@/content/help/articles";
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "Cold email rules, from the Scout help center";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  const article = getHelpArticle("cold-email")!;
  return ogImage({ eyebrow: `Help · ${article.category}`, title: article.title, description: article.description });
}
