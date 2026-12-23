import { AUDIENCES, getAudience } from "@/content/audiences";
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "Scout for freelancers and agencies";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return AUDIENCES.map((audience) => ({ audience: audience.id }));
}

export default async function Image({ params }: { params: Promise<{ audience: string }> }) {
  const audience = getAudience((await params).audience) ?? AUDIENCES[0]!;
  return ogImage({
    eyebrow: `Scout for ${audience.label.toLowerCase()}`,
    title: audience.title,
    description: audience.metaDescription,
  });
}
