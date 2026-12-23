import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { RevealGroup, RevealItem } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { getPlan } from "@/config/plans";
import { routes } from "@/config/routes";

type Props = {
  title?: string;
  description?: string;
};

/** The closing call to action: start the free trial. */
export function CtaBand({
  title = "Find the businesses that need you",
  description = "Search your city, see which local sites are losing customers, and send a report they will actually read.",
}: Props) {
  const trialLeads = getPlan("trial").credits;
  return (
    <section aria-labelledby="cta-heading" className="border-t">
      <Container>
        <RevealGroup className="flex flex-col items-start gap-6 py-16 sm:py-24 md:flex-row md:items-end md:justify-between">
          <RevealItem className="flex max-w-xl flex-col gap-3">
            <h2 id="cta-heading" className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              {title}
            </h2>
            <p className="text-lg text-muted-foreground text-pretty">{description}</p>
          </RevealItem>
          <RevealItem className="flex flex-col gap-2">
            <Button asChild size="lg" variant="brand" className="h-11 px-5 text-base">
              <Link href={routes.signup}>
                Start free <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Link>
            </Button>
            <p className="text-sm text-muted-foreground">
              <span className="num">{trialLeads}</span> free leads. No card needed.
            </p>
          </RevealItem>
        </RevealGroup>
      </Container>
    </section>
  );
}
