import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTrail } from "@/components/navigation/page-trail";
import { Container } from "@/components/layout/container";
import { AudienceChecks } from "@/components/marketing/audience-checks";
import { AudienceProblems } from "@/components/marketing/audience-problems";
import { CtaBand } from "@/components/marketing/cta-band";
import { FaqList } from "@/components/marketing/faq-list";
import { FeatureRow } from "@/components/marketing/feature-row";
import { SampleCard } from "@/components/marketing/sample-card";
import { SectionHeading } from "@/components/marketing/section-heading";
import { JsonLd } from "@/components/seo/json-ld";
import { Button } from "@/components/ui/button";
import { getPlan } from "@/config/plans";
import { routes } from "@/config/routes";
import { AUDIENCES, getAudience } from "@/content/audiences";
import { FEATURES } from "@/content/features";
import { SAMPLES } from "@/content/samples";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbSchema } from "@/lib/seo/schema";

// The whole page depends on the slug, so there is no shared shell to prefetch.
export const instant = false;

export function generateStaticParams() {
  return AUDIENCES.map((audience) => ({ audience: audience.id }));
}

export async function generateMetadata({ params }: PageProps<"/for/[audience]">): Promise<Metadata> {
  const audience = getAudience((await params).audience);
  if (!audience) return { title: "Page not found" };
  return pageMetadata({
    title: audience.metaTitle,
    description: audience.metaDescription,
    path: routes.forAudience(audience.id),
    absoluteTitle: true,
  });
}

export default async function AudiencePage({ params }: PageProps<"/for/[audience]">) {
  const audience = getAudience((await params).audience);
  if (!audience) notFound();
  const features = audience.featureIds
    .map((id) => FEATURES.find((feature) => feature.id === id))
    .filter((feature) => feature !== undefined);

  return (
    <>
      <Container className="flex flex-col gap-8 py-16 sm:py-24">
        <PageTrail
          back={{ href: routes.home, label: "Home" }}
          crumbs={[{ label: "Home", href: routes.home }, { label: `For ${audience.inSentence}` }]}
        />
        <SectionHeading
          as="h1"
          id="audience-heading"
          eyebrow={`For ${audience.inSentence}`}
          title={audience.title}
          description={audience.description}
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button asChild size="lg" variant="brand" className="h-11 w-fit px-5 text-base">
            <Link href={routes.signup}>
              Start free <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Link>
          </Button>
          <p className="text-sm text-muted-foreground">
            <span className="num">{getPlan("trial").credits}</span> free leads. No card needed.
          </p>
        </div>
      </Container>

      <section aria-labelledby="problems-heading" className="border-t">
        <Container className="flex flex-col gap-10 py-16 sm:py-24">
          <SectionHeading id="problems-heading" eyebrow="The problem" title="Why winning local clients is slow" />
          <AudienceProblems problems={audience.problems} />
        </Container>
      </section>

      <section aria-labelledby="audience-features-heading" className="border-t">
        <Container className="flex flex-col gap-16 py-16 sm:gap-24 sm:py-24">
          <SectionHeading id="audience-features-heading" eyebrow="How Scout helps" title="The parts you will use most" />
          {features.map((feature, index) => (
            <FeatureRow key={feature.id} feature={feature} flip={index % 2 === 1} as="h3" />
          ))}
        </Container>
      </section>

      <section aria-labelledby="checks-heading" className="border-t">
        <Container className="flex flex-col gap-10 py-16 sm:py-24">
          <SectionHeading id="checks-heading" title={audience.checks.title} />
          <AudienceChecks items={audience.checks.items} />
        </Container>
      </section>

      <section aria-labelledby="audience-samples-heading" className="border-t">
        <Container className="flex flex-col gap-10 py-16 sm:py-24">
          <SectionHeading
            id="audience-samples-heading"
            eyebrow="Sample reports"
            title="See a real report"
            description="Made by Scout on real local business websites."
          />
          <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {SAMPLES.slice(0, 3).map((sample) => (
              <li key={sample.slug} className="flex">
                <SampleCard sample={sample} />
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="audience-faq-heading" className="border-t">
        <Container size="md" className="flex flex-col gap-8 py-16 sm:py-24">
          <SectionHeading id="audience-faq-heading" title="Questions" />
          <FaqList items={audience.faq} />
        </Container>
      </section>

      <CtaBand />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: routes.home },
          { name: audience.label, path: routes.forAudience(audience.id) },
        ])}
      />
    </>
  );
}
