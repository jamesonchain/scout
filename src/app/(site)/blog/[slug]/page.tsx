import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Prose } from "@/components/help/prose";
import { Container } from "@/components/layout/container";
import { CtaBand } from "@/components/marketing/cta-band";
import { JsonLd } from "@/components/seo/json-ld";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";
import { POSTS, getPost } from "@/content/blog/posts";
import { formatPostDate } from "@/lib/blog";
import { pageMetadata } from "@/lib/seo/metadata";
import { articleSchema, breadcrumbSchema } from "@/lib/seo/schema";

// The whole page depends on the slug, so there is no shared shell to prefetch.
export const instant = false;

export function generateStaticParams() {
  return POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = getPost((await params).slug);
  if (!post) return { title: "Post not found" };
  return pageMetadata({
    title: post.title,
    description: post.description,
    path: routes.blogPost(post.slug),
    type: "article",
    publishedTime: post.publishedAt,
  });
}

export default async function BlogPostPage({ params }: PageProps<"/blog/[slug]">) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  const { default: Content } = await import(`@/content/blog/${post.slug}.mdx`);
  const others = POSTS.filter((p) => p.slug !== post.slug);

  return (
    <>
      <Container size="sm" className="flex flex-col gap-8 py-16 sm:py-24">
        <Link
          href={routes.blog}
          className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          All posts
        </Link>
        <article className="flex flex-col gap-6">
          <header className="flex flex-col gap-3">
            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{post.title}</h1>
            <p className="text-sm text-muted-foreground">
              <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt)}</time>
              {" · "}
              <span className="num">{post.readingMinutes}</span> min read
            </p>
          </header>
          <Prose className="[&_table]:my-6 [&_table]:w-full [&_table]:text-sm [&_td]:border-b [&_td]:py-2 [&_td]:pr-4 [&_th]:border-b [&_th]:py-2 [&_th]:pr-4 [&_th]:text-left [&_th]:font-medium">
            <Content />
          </Prose>
        </article>
        {others.length > 0 ? (
          <nav aria-labelledby="more-posts" className="flex flex-col gap-4 border-t pt-8">
            <h2 id="more-posts" className="text-sm font-medium text-muted-foreground">
              More from the blog
            </h2>
            <ul className="flex flex-col gap-3">
              {others.map((other) => (
                <li key={other.slug}>
                  <Link href={routes.blogPost(other.slug)} className="font-medium underline-offset-4 hover:underline">
                    {other.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </Container>
      <CtaBand />
      <JsonLd
        data={[
          articleSchema({
            title: post.title,
            description: post.description,
            path: routes.blogPost(post.slug),
            publishedAt: post.publishedAt,
            author: siteConfig.name,
          }),
          breadcrumbSchema([
            { name: "Home", path: routes.home },
            { name: "Blog", path: routes.blog },
            { name: post.title, path: routes.blogPost(post.slug) },
          ]),
        ]}
      />
    </>
  );
}
