import { Container } from "@/components/layout/container";
import { CtaBand } from "@/components/marketing/cta-band";
import { FaqList } from "@/components/marketing/faq-list";
import { PlanComparison } from "@/components/marketing/plan-comparison";
import { PricingPlans } from "@/components/marketing/pricing-plans";
import { SectionHeading } from "@/components/marketing/section-heading";
import { JsonLd } from "@/components/seo/json-ld";
import { routes } from "@/config/routes";
import { PRICING_FAQ } from "@/content/pricing-faq";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbSchema, softwareApplicationSchema } from "@/lib/seo/schema";

export const metadata = pageMetadata({
  title: "Pricing",
  description:
    "Start free with 5 leads. Starter $29 once for 100 leads, Pro $49 a month for 400 leads with white label and proposals, Agency $149 once for 1,000 leads and 3 seats.",
  path: routes.pricing,
});

export default function PricingPage() {
  return (
    <>
      <Container className="flex flex-col gap-12 py-16 sm:py-24">
        <SectionHeading
          as="h1"
          id="pricing-heading"
          eyebrow="Pricing"
          title="Pay for the leads you scan. Nothing else."
          description="Searching is free. A lead costs one credit the first time you scan it, and credits never expire. Start with five on us."
        />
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
