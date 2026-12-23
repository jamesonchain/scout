import { POSTS, getPost } from "@/content/blog/posts";
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "A post from the Scout blog";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return POSTS.map((post) => ({ slug: post.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const post = getPost((await params).slug) ?? POSTS[0]!;
  return ogImage({ eyebrow: "Scout blog", title: post.title, description: post.description });
}
