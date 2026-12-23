import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { FeatureRow } from "@/components/marketing/feature-row";
import { SectionHeading } from "@/components/marketing/section-heading";
import { Reveal } from "@/components/motion/reveal";
import { routes } from "@/config/routes";
import { FEATURES } from "@/content/features";

/** The product, one job at a time, each shown with a real screenshot. */
export function FeaturesSection() {
  return (
    <section id="features" aria-labelledby="features-heading" className="border-t">
      <Container className="flex flex-col gap-16 py-16 sm:gap-24 sm:py-24">
        <Reveal>
          <SectionHeading
            id="features-heading"
            eyebrow="The product"
            title="Everything between “who should I pitch?” and “they said yes”"
            description="One workspace for finding leads, proving what is wrong with their site, and following up until the deal closes."
          />
        </Reveal>
        {FEATURES.map((feature, index) => (
          <FeatureRow key={feature.id} feature={feature} flip={index % 2 === 1} as="h3" />
        ))}
        <Link
          href={routes.features}
          className="inline-flex items-center gap-1 self-start text-sm font-medium underline-offset-4 hover:underline"
        >
          See every feature <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Container>
    </section>
  );
}
