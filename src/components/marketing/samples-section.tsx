import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { SampleCard } from "@/components/marketing/sample-card";
import { SectionHeading } from "@/components/marketing/section-heading";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import { routes } from "@/config/routes";
import { SAMPLES } from "@/content/samples";

/** Real reports Scout made on real local businesses, linking to the full report pages. */
export function SamplesSection() {
  return (
    <section id="examples" aria-labelledby="samples-heading" className="border-t">
      <Container className="flex flex-col gap-12 py-16 sm:py-24">
        <Reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            id="samples-heading"
            eyebrow="Sample reports"
            title="What your prospects will see"
            description="Real reports from real Scout searches. Open one to see the page a business owner gets."
          />
          <Link
            href={routes.examples}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
          >
            All sample reports <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Reveal>
        <RevealGroup as="ul" className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SAMPLES.slice(0, 3).map((sample) => (
            <RevealItem as="li" key={sample.slug} className="flex">
              <SampleCard sample={sample} />
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  );
}
