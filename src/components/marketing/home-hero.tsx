import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { HeroScene } from "@/components/marketing/hero/hero-scene";
import { Magnetic } from "@/components/motion/magnetic";
import { Snowfall } from "@/components/seasonal/snowfall";
import { Button } from "@/components/ui/button";
import { getPlan } from "@/config/plans";
import { routes } from "@/config/routes";

const HEADLINE = ["Website", "audits", "and", "branded", "reports", "that", "win", "you"] as const;

/** The first screen of the home page: audits and branded reports first, finding businesses second, and two ways in. */
export function HomeHero() {
  const trialLeads = getPlan("trial").credits;
  return (
    <section id="hero" aria-labelledby="hero-heading" className="relative isolate overflow-hidden">
      <div className="hero-aurora" aria-hidden="true" />
      <Snowfall />
      <Container className="relative z-10 flex flex-col items-center gap-5 pt-12 pb-8 text-center md:gap-6 md:pt-24 md:pb-12">
        <p className="season-only inline-flex items-center gap-1.5 rounded-full border border-festive/25 bg-festive-subtle px-3 py-1 text-sm font-medium text-festive">
          <Sparkles className="size-3.5" aria-hidden="true" />
          Merry Christmas from Scout
        </p>
        {/* Words rise in one by one; the sentence is still one heading to screen readers. */}
        <h1 id="hero-heading" className="max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
          {HEADLINE.map((word, index) => (
            <span key={word + index}>
              <span className="hero-word" style={{ "--i": index } as React.CSSProperties}>
                {word}
              </span>{" "}
            </span>
          ))}
          <span className="hero-shimmer inline-block" style={{ "--i": HEADLINE.length } as React.CSSProperties}>
            clients
          </span>
          .
        </h1>
        <p className="max-w-2xl text-lg text-muted-foreground text-pretty line-clamp-2 md:line-clamp-none">
          Scout checks a business&apos;s website for speed, mobile, search, trust and more, then turns what it finds into a
          report in their own colors, with a redesign preview and a pitch you send yourself. It can also find businesses
          in any city that need the work. Built for freelancers and small agencies.
        </p>
        <div className="flex w-full max-w-sm flex-col items-stretch gap-3 md:w-auto md:max-w-none md:flex-row md:items-center">
          <Magnetic>
            <Button asChild size="lg" variant="brand" className="h-[52px] w-full px-5 text-base transition-transform active:scale-[0.97] md:w-auto">
              <Link href={routes.signup}>
                Get your {trialLeads} free leads <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Link>
            </Button>
          </Magnetic>
          <Button asChild size="lg" variant="outline" className="h-[52px] w-full px-5 text-base transition-transform active:scale-[0.97] md:w-auto">
            <a href="#try">Try it now</a>
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">No card needed.</p>
        <div className="mt-6 w-full max-w-5xl">
          <HeroScene />
        </div>
      </Container>
    </section>
  );
}
