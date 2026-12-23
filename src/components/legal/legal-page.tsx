import { Prose } from "@/components/help/prose";
import { Container } from "@/components/layout/container";
import { PageTrail } from "@/components/navigation/page-trail";
import { JsonLd } from "@/components/seo/json-ld";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";
import { breadcrumbSchema } from "@/lib/seo/schema";

type Props = {
  title: string;
  /** ISO date the page last changed. */
  updated: string;
  summary: string;
  /** Site path, for breadcrumb markup. */
  path?: string;
  children: React.ReactNode;
};

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(iso));

/** Layout for privacy, terms and refund pages: title, date, a plain summary, then the full text. */
export function LegalPage({ title, updated, summary, path, children }: Props) {
  return (
    <Container size="sm" className="flex flex-col gap-8 py-16 sm:py-24">
      <PageTrail back={{ href: routes.home, label: "Home" }} crumbs={[{ label: "Home", href: routes.home }, { label: title }]} />
      <header className="flex flex-col gap-3">
        <p className="text-sm font-medium text-brand-text">Legal</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        <p className="text-xs text-muted-foreground">
          Last updated <time dateTime={updated}>{formatDate(updated)}</time>
        </p>
      </header>
      <div className="rounded-[10px] border bg-muted/40 p-5 text-[15px] leading-7">
        <p className="font-medium">In short</p>
        <p className="text-muted-foreground">{summary}</p>
      </div>
      <Prose>{children}</Prose>
      <p className="border-t pt-6 text-sm text-muted-foreground">
        Questions? Email{" "}
        <a href={`mailto:${siteConfig.supportEmail}`} className="font-medium text-foreground underline underline-offset-4">
          {siteConfig.supportEmail}
        </a>
        .
      </p>
      {path ? (
        <JsonLd
          data={breadcrumbSchema([
            { name: "Home", path: routes.home },
            { name: title, path },
          ])}
        />
      ) : null}
    </Container>
  );
}
