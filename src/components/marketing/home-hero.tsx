import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import { getPlan } from "@/config/plans";
import { routes } from "@/config/routes";

/** The first screen of the home page: what Scout does, in one line, and two ways in. */
export function HomeHero() {
  const trialLeads = getPlan("trial").credits;
  return (
    <Container className="flex flex-col items-center gap-6 pt-16 pb-12 text-center sm:pt-24">
      <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
        Find businesses anywhere in the world that need a website.
      </h1>
      <p className="max-w-2xl text-lg text-muted-foreground text-pretty">
        With their contact details and a ready pitch. Search any niche in any city, region or country, spot the
        businesses with a weak website or none at all, and send each one a branded report and an email that names
        what is wrong. Built for freelancers and small agencies.
      </p>
      <div className="flex flex-col items-center gap-3 sm:flex-row">
        <Button asChild size="lg" variant="brand" className="h-11 px-5 text-base">
          <Link href={routes.signup}>
            Start free <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline" className="h-11 px-5 text-base">
          <a href="#demo">Try the demo</a>
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        <span className="num">{trialLeads}</span> free leads. No card needed.
      </p>
    </Container>
  );
}
