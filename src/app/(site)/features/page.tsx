import { Container } from "@/components/layout/container";
import { CtaBand } from "@/components/marketing/cta-band";
import { FeatureRow } from "@/components/marketing/feature-row";
import { FeaturesSection } from "@/components/marketing/features-section";
import { MoreFeatures } from "@/components/marketing/more-features";
import { SectionHeading } from "@/components/marketing/section-heading";
import { PageTrail } from "@/components/navigation/page-trail";
import { JsonLd } from "@/components/seo/json-ld";
import { routes } from "@/config/routes";
import { FEATURES } from "@/content/features";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbSchema } from "@/lib/seo/schema";

export const metadata = pageMetadata({
  title: "Features",
  description:
    "Find businesses anywhere in the world that need a website, with their public contact details. Audit their sites, share branded reports, send a ready pitch and track deals to won.",
  path: routes.features,
});

export default function FeaturesPage() {
  return (
    <>
      <Container className="flex flex-col gap-16 py-16 sm:gap-24 sm:py-24">
        <PageTrail back={{ href: routes.home, label: "Home" }} crumbs={[{ label: "Home", href: routes.home }, { label: "Features" }]} className="-mb-6 sm:-mb-14" />
        <SectionHeading
          as="h1"
          id="features-heading"
          eyebrow="Features"
          title="Find, audit, pitch and close in one place"
          description="Scout covers the whole job of winning web clients from businesses anywhere in the world. Every screenshot on this page is the real app."
        />
      </Container>

      <FeaturesSection headingId="features-overview-heading" linkToFeatures={false} />

      <Container className="flex flex-col gap-16 border-t py-16 sm:gap-24 sm:py-24">
        {FEATURES.map((feature, index) => (
          <FeatureRow key={feature.id} feature={feature} flip={index % 2 === 1} />
        ))}
      </Container>

      <section aria-labelledby="more-heading" className="border-t">
        <Container className="flex flex-col gap-10 py-16 sm:py-24">
          <SectionHeading id="more-heading" title="And the details that save you time" />
          <MoreFeatures />
        </Container>
      </section>

      <CtaBand />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: routes.home },
          { name: "Features", path: routes.features },
        ])}
      />
    </>
  );
}
