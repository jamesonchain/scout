import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { PricingPlans } from "@/components/marketing/pricing-plans";
import { SectionHeading } from "@/components/marketing/section-heading";
import { Reveal } from "@/components/motion/reveal";
import { routes } from "@/config/routes";
import { cachedLaunchOffer } from "@/server/billing/launch-offer";

/** The plans, the same component and config as the pricing page. */
export async function PricingSection() {
  const launchOffer = await cachedLaunchOffer();
  return (
    <section id="pricing" aria-labelledby="home-pricing-heading" className="scroll-mt-20 border-t">
      <Container className="flex flex-col gap-12 py-16 sm:py-24">
        <Reveal>
          <SectionHeading
            id="home-pricing-heading"
            eyebrow="Pricing"
            title="Pay for the leads you scan"
            description="Searching is free and credits never expire. Pay once, or go Pro for leads every month."
          />
        </Reveal>
        <PricingPlans launchOffer={launchOffer} />
        <Link
          href={routes.pricing}
          className="inline-flex items-center gap-1 self-start text-sm font-medium underline-offset-4 hover:underline"
        >
          Compare plans in detail <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Container>
    </section>
  );
}
