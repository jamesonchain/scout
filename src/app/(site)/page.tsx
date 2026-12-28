import { Container } from "@/components/layout/container";
import { CtaBand } from "@/components/marketing/cta-band";
import { DemoSection } from "@/components/marketing/demo-section";
import { FaqList } from "@/components/marketing/faq-list";
import { FeaturesSection } from "@/components/marketing/features-section";
import { HomeHero } from "@/components/marketing/home-hero";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { PricingSection } from "@/components/marketing/pricing-section";
import { RoastSection } from "@/components/marketing/roast-section";
import { SamplesSection } from "@/components/marketing/samples-section";
import { SectionHeading } from "@/components/marketing/section-heading";
import { TryItPlayground } from "@/components/marketing/try-it-playground";
import { Reveal } from "@/components/motion/reveal";
import { JsonLd } from "@/components/seo/json-ld";
import { routes } from "@/config/routes";
import { HOME_FAQ } from "@/content/home-faq";
import { pageMetadata } from "@/lib/seo/metadata";
import { organizationSchema, softwareApplicationSchema, websiteSchema } from "@/lib/seo/schema";

export const metadata = pageMetadata({
  title: "Scout: website audits and branded reports that win you clients",
  description:
    "Audit any business's website and send a branded report with a redesign preview and a ready pitch. Scout also finds the businesses that need one.",
  path: routes.home,
  absoluteTitle: true,
});

export default function Home() {
  return (
    <>
      <HomeHero />
      <TryItPlayground />
      <DemoSection />
      <HowItWorks />
      <FeaturesSection />
      <SamplesSection />
      <RoastSection />
      <PricingSection />
      <section id="faq" aria-labelledby="home-faq-heading" className="border-t">
        <Container size="md" className="flex flex-col gap-8 py-16 sm:py-24">
          <Reveal>
            <SectionHeading id="home-faq-heading" eyebrow="FAQ" title="Questions people ask" />
          </Reveal>
          <Reveal>
            <FaqList items={HOME_FAQ} />
          </Reveal>
        </Container>
      </section>
      <CtaBand />
      <JsonLd data={[organizationSchema(), websiteSchema(), softwareApplicationSchema()]} />
    </>
  );
}
