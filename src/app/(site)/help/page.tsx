import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { PageTrail } from "@/components/navigation/page-trail";
import { JsonLd } from "@/components/seo/json-ld";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";
import { HELP_ARTICLES } from "@/content/help/articles";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbSchema } from "@/lib/seo/schema";

export const metadata = pageMetadata({
  title: "Help center",
  description: "Guides for finding, auditing and pitching local businesses with Scout.",
  path: routes.help,
});

export default function HelpPage() {
  const categories = [...new Set(HELP_ARTICLES.map((a) => a.category))];

  return (
    <Container size="md" className="flex flex-col gap-12 py-16 sm:py-24">
      <PageTrail back={{ href: routes.home, label: "Home" }} crumbs={[{ label: "Home", href: routes.home }, { label: "Help center" }]} />
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Help center</h1>
        <p className="max-w-xl text-muted-foreground">
          Guides for finding, auditing and pitching local businesses with Scout.
        </p>
      </header>

      {categories.map((category) => (
        <section key={category} aria-labelledby={`help-${category}`} className="flex flex-col gap-3">
          <h2 id={`help-${category}`} className="text-sm font-medium text-muted-foreground">
            {category}
          </h2>
          <ul className="divide-y overflow-hidden rounded-lg border">
            {HELP_ARTICLES.filter((a) => a.category === category).map((article) => (
              <li key={article.slug}>
                <Link
                  href={routes.helpArticle(article.slug)}
                  className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="font-medium">{article.title}</span>
                    <span className="text-sm text-muted-foreground">{article.description}</span>
                  </div>
                  <ArrowRight
                    className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section aria-labelledby="help-contact" className="flex flex-col gap-2 rounded-lg border bg-muted/40 px-5 py-4">
        <h2 id="help-contact" className="font-medium">
          Still need help?
        </h2>
        <p className="text-sm text-muted-foreground">
          Email{" "}
          <a href={`mailto:${siteConfig.supportEmail}`} className="font-medium text-foreground underline underline-offset-4">
            {siteConfig.supportEmail}
          </a>{" "}
          and a person will answer.
        </p>
      </section>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: routes.home },
          { name: "Help center", path: routes.help },
        ])}
      />
    </Container>
  );
}
