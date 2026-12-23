import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/marketing/section-heading";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import { CATEGORY_ORDER } from "@/config/score-categories";

const STEPS = [
  {
    title: "Search a niche anywhere",
    body: "Type “dentists” and any city, region or country. Scout finds local businesses from OpenStreetMap and map listings, with or without a website, and drops duplicates. Finding them is free.",
  },
  {
    title: "Score them and find contacts",
    body: `Scout checks ${CATEGORY_ORDER.length} areas, from speed and mobile to booking and trust, gives each lead an Opportunity Score from 0 to 100, and gathers the emails, phones and social pages the business publishes.`,
  },
  {
    title: "Send the report, track the deal",
    body: "Share a report in the business's own colors, send the drafted pitch from your own inbox or WhatsApp, and move the deal to won.",
  },
] as const;

/** Three steps from an empty search box to a signed client. */
export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-heading" className="border-t">
      <Container className="flex flex-col gap-12 py-16 sm:py-24">
        <Reveal>
          <SectionHeading id="how-heading" eyebrow="How it works" title="From a city to a client in three steps" />
        </Reveal>
        <RevealGroup as="ol" className="grid gap-px overflow-hidden rounded-[10px] border bg-border md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="bg-card p-6 sm:p-8">
              <RevealItem className="flex flex-col gap-3">
                <span className="num text-sm text-brand-text">{String(index + 1).padStart(2, "0")}</span>
                <h3 className="text-lg font-medium">{step.title}</h3>
                <p className="text-sm text-muted-foreground text-pretty">{step.body}</p>
              </RevealItem>
            </li>
          ))}
        </RevealGroup>
      </Container>
    </section>
  );
}
