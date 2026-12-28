import { Container } from "@/components/layout/container";
import { CtaBand } from "@/components/marketing/cta-band";
import { SampleCard } from "@/components/marketing/sample-card";
import { RedesignShowcase } from "@/components/marketing/samples-section";
import { SectionHeading } from "@/components/marketing/section-heading";
import { PageTrail } from "@/components/navigation/page-trail";
import { JsonLd } from "@/components/seo/json-ld";
import { routes } from "@/config/routes";
import { SAMPLES } from "@/content/samples";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbSchema } from "@/lib/seo/schema";

export const metadata = pageMetadata({
  title: "Sample reports",
  description:
    "Real audit reports Scout made on real local business websites: Opportunity Scores, the issues found, and redesign previews in each business's own colors.",
  path: routes.examples,
});

export default function ExamplesPage() {
  return (
    <>
      <Container className="flex flex-col gap-12 py-16 sm:py-24">
        <PageTrail back={{ href: routes.home, label: "Home" }} crumbs={[{ label: "Home", href: routes.home }, { label: "Sample reports" }]} />
        <SectionHeading
          as="h1"
          id="examples-heading"
          eyebrow="Sample reports"
          title="Real reports on real local businesses"
          description="We ran real searches with Scout in cities in the US and UK, scanned what came up, and kept the report each business would get. Nothing here is edited or made up."
        />
        <h2 className="sr-only">All sample reports</h2>
        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SAMPLES.map((sample, index) => (
            <li key={sample.slug} className="flex">
              <SampleCard sample={sample} priority={index < 3} />
            </li>
          ))}
        </ul>
        <p className="max-w-2xl text-sm text-muted-foreground text-pretty">
          Each sample is a snapshot from the day it was scanned; the sites may have changed since. Business owners can
          ask for a sample to be taken down from the link at the foot of each report.
        </p>
      </Container>
      <section aria-label="Redesign preview" className="border-t">
        <Container className="py-16 sm:py-24">
          <RedesignShowcase />
        </Container>
      </section>
      <CtaBand title="Make reports like these for your city" />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: routes.home },
          { name: "Sample reports", path: routes.examples },
        ])}
      />
    </>
  );
}
