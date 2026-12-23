import Link from "next/link";
import { Container } from "@/components/layout/container";
import { CtaBand } from "@/components/marketing/cta-band";
import { SectionHeading } from "@/components/marketing/section-heading";
import { PageTrail } from "@/components/navigation/page-trail";
import { JsonLd } from "@/components/seo/json-ld";
import { routes } from "@/config/routes";
import { POSTS } from "@/content/blog/posts";
import { formatPostDate } from "@/lib/blog";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbSchema } from "@/lib/seo/schema";

export const metadata = pageMetadata({
  title: "Blog",
  description:
    "Practical guides for freelancers and agencies winning web clients from local businesses: finding leads, auditing sites and writing cold emails that get replies.",
  path: routes.blog,
});

export default function BlogPage() {
  return (
    <>
      <Container size="md" className="flex flex-col gap-12 py-16 sm:py-24">
        <PageTrail back={{ href: routes.home, label: "Home" }} crumbs={[{ label: "Home", href: routes.home }, { label: "Blog" }]} />
        <SectionHeading
          as="h1"
          id="blog-heading"
          eyebrow="Blog"
          title="Guides for winning local web clients"
          description="How to find businesses that need you, make the case, and get a reply."
        />
        <ul className="flex flex-col divide-y border-y">
          {POSTS.map((post) => (
            <li key={post.slug}>
              <article className="group relative flex flex-col gap-2 py-8">
                <p className="text-sm text-muted-foreground">
                  <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt)}</time>
                  {" · "}
                  <span className="num">{post.readingMinutes}</span> min read
                </p>
                <h2 className="text-xl font-semibold tracking-tight text-balance">
                  <Link
                    href={routes.blogPost(post.slug)}
                    className="after:absolute after:inset-0 group-hover:underline group-hover:underline-offset-4 focus-visible:outline-none"
                  >
                    {post.title}
                  </Link>
                </h2>
                <p className="text-muted-foreground text-pretty">{post.description}</p>
                <span
                  className="pointer-events-none absolute -inset-x-3 inset-y-3 rounded-[10px] ring-ring/50 group-has-[a:focus-visible]:ring-3"
                  aria-hidden="true"
                />
              </article>
            </li>
          ))}
        </ul>
      </Container>
      <CtaBand />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: routes.home },
          { name: "Blog", path: routes.blog },
        ])}
      />
    </>
  );
}
