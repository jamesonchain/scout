import { PageTrail } from "@/components/navigation/page-trail";
import { Container } from "@/components/layout/container";
import { CtaBand } from "@/components/marketing/cta-band";
import { SectionHeading } from "@/components/marketing/section-heading";
import { JsonLd } from "@/components/seo/json-ld";
import { routes } from "@/config/routes";
import { CHANGELOG } from "@/content/changelog";
import { formatPostDate } from "@/lib/blog";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbSchema } from "@/lib/seo/schema";

export const metadata = pageMetadata({
  title: "Changelog",
  description: "What is new in Scout: every release, newest first.",
  path: routes.changelog,
});

export default function ChangelogPage() {
  return (
    <>
      <Container size="md" className="flex flex-col gap-12 py-16 sm:py-24">
        <PageTrail back={{ href: routes.home, label: "Home" }} crumbs={[{ label: "Home", href: routes.home }, { label: "Changelog" }]} />
        <SectionHeading as="h1" id="changelog-heading" eyebrow="Changelog" title="What is new in Scout" />
        <ol className="flex flex-col">
          {CHANGELOG.map((entry) => (
            <li
              key={entry.title}
              className="grid gap-3 border-t py-10 first:border-t-0 first:pt-0 md:grid-cols-[10rem_minmax(0,1fr)] md:gap-8"
            >
              <time dateTime={entry.date} className="text-sm text-muted-foreground">
                {formatPostDate(entry.date)}
              </time>
              <article className="flex flex-col gap-3">
                <h2 className="text-xl font-semibold tracking-tight">{entry.title}</h2>
                <p className="text-muted-foreground text-pretty">{entry.summary}</p>
                <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm marker:text-muted-foreground">
                  {entry.changes.map((change) => (
                    <li key={change}>{change}</li>
                  ))}
                </ul>
              </article>
            </li>
          ))}
        </ol>
      </Container>
      <CtaBand />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: routes.home },
          { name: "Changelog", path: routes.changelog },
        ])}
      />
    </>
  );
}
