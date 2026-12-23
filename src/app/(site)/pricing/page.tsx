import { Container } from "@/components/layout/container";
import { CtaBand } from "@/components/marketing/cta-band";
import { FaqList } from "@/components/marketing/faq-list";
import { PlanComparison } from "@/components/marketing/plan-comparison";
import { PricingPlans } from "@/components/marketing/pricing-plans";
import { SectionHeading } from "@/components/marketing/section-heading";
import { PageTrail } from "@/components/navigation/page-trail";
import { JsonLd } from "@/components/seo/json-ld";
import { getPlan } from "@/config/plans";
import { routes } from "@/config/routes";
import { PRICING_FAQ } from "@/content/pricing-faq";
import { pricingSummary } from "@/lib/pricing";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbSchema, softwareApplicationSchema } from "@/lib/seo/schema";

export const metadata = pageMetadata({
  title: "Pricing",
  description: pricingSummary(),
  path: routes.pricing,
});

export default function PricingPage() {
  return (
    <>
      <Container className="flex flex-col gap-12 py-16 sm:py-24">
        <PageTrail back={{ href: routes.home, label: "Home" }} crumbs={[{ label: "Home", href: routes.home }, { label: "Pricing" }]} />
        <SectionHeading
          as="h1"
          id="pricing-heading"
          eyebrow="Pricing"
          title="Pay for the leads you scan. Nothing else."
          description={`Finding businesses anywhere in the world is free. A lead costs one credit the first time you scan it or write its pitch, and credits never expire. Your first ${getPlan("trial").credits} are on us.`}
        />
        <h2 className="sr-only">Plans</h2>
        <PricingPlans />
      </Container>

      <Container className="flex flex-col gap-8 pb-16 sm:pb-24">
        <SectionHeading id="compare-heading" title="Compare plans" />
        <PlanComparison />
      </Container>

      <Container size="md" className="flex flex-col gap-8 pb-16 sm:pb-24">
        <SectionHeading id="faq-heading" title="Questions about pricing" />
        <FaqList items={PRICING_FAQ} />
      </Container>

      <CtaBand />
      <JsonLd
        data={[
          softwareApplicationSchema(),
          breadcrumbSchema([
            { name: "Home", path: routes.home },
            { name: "Pricing", path: routes.pricing },
          ]),
        ]}
      />
    </>
  );
}
