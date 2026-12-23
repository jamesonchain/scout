import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Prose } from "@/components/help/prose";
import { Container } from "@/components/layout/container";
import { JsonLd } from "@/components/seo/json-ld";
import { routes } from "@/config/routes";
import type { HelpArticle as HelpArticleData } from "@/content/help/articles";
import { formatPostDate } from "@/lib/blog";
import { breadcrumbSchema } from "@/lib/seo/schema";

/** The frame of a help article: back link, title, date and long-form body. */
export function HelpArticle({ article, children }: { article: HelpArticleData; children: React.ReactNode }) {
  return (
    <Container size="sm" className="flex flex-col gap-8 py-16 sm:py-24">
      <Link
        href={routes.help}
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Help center
      </Link>
      <header className="flex flex-col gap-3">
        <p className="text-sm font-medium text-brand-text">{article.category}</p>
        <h1 className="text-3xl font-semibold tracking-tight">{article.title}</h1>
        <p className="text-muted-foreground">{article.description}</p>
        <p className="text-xs text-muted-foreground">
          Updated <time dateTime={article.updated}>{formatPostDate(article.updated)}</time>
        </p>
      </header>
      <Prose>{children}</Prose>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: routes.home },
          { name: "Help center", path: routes.help },
          { name: article.title, path: routes.helpArticle(article.slug) },
        ])}
      />
    </Container>
  );
}
