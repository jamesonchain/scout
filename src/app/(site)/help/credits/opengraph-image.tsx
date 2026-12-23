import { getHelpArticle } from "@/content/help/articles";
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "A Scout help article";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  const article = getHelpArticle("credits")!;
  return ogImage({ title: article.title });
}
