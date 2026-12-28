import Image from "next/image";
import { Container } from "@/components/layout/container";
import { HowItWorksScroll } from "@/components/marketing/how-it-works-scroll";
import { SectionHeading } from "@/components/marketing/section-heading";
import { CATEGORY_ORDER, SCORE_CATEGORIES } from "@/config/score-categories";
import { getSample } from "@/content/samples";
import { cn } from "@/lib/utils";

/** The story follows one real sample from search to report: a dentist in Leeds. */
const SAMPLE = getSample("paul-calder-dental-leeds")!;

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

/** A value that runs from 0 to 1 while the story's progress --p goes from `from` to `from + span`. */
const t = (from: number, span: number) => `clamp(0, calc((var(--p) - ${from}) / ${span}), 1)`;

function SearchStep() {
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-5 shadow-sm">
      {[
        { label: "Niche", value: "Dentists", from: 0.03 },
        { label: "City", value: SAMPLE.search.location, from: 0.13 },
      ].map((field) => (
        <div key={field.label} className="flex flex-col gap-1.5">
          <span className="text-xs text-muted-foreground">{field.label}</span>
          <span className="flex h-10 items-center rounded-md border px-3 text-sm">
            <span className="story-type" style={{ "--t": t(field.from, 0.09) } as React.CSSProperties}>
              {field.value}
            </span>
          </span>
        </div>
      ))}
      <span
        className="story-piece mt-1 inline-flex h-9 w-fit items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground"
        style={{ "--t": t(0.24, 0.05) } as React.CSSProperties}
      >
        Find businesses
      </span>
    </div>
  );
}

function ScoreStep() {
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border bg-card p-5 shadow-sm">
      <p className="text-sm font-medium">
        {SAMPLE.business.name} <span className="font-normal text-muted-foreground">· {SAMPLE.business.city}</span>
      </p>
      {CATEGORY_ORDER.filter((category) => typeof SAMPLE.categoryScores[category] === "number").map((category, index) => {
        const value = SAMPLE.categoryScores[category]!;
        return (
          <div key={category} className="grid grid-cols-[6.5rem_1fr_2rem] items-center gap-3 text-xs">
            <span className="text-muted-foreground">{SCORE_CATEGORIES[category].label}</span>
            <span className="h-1.5 overflow-hidden rounded-full bg-muted">
              <span
                className={cn("story-bar block h-full rounded-full", value >= 80 ? "bg-success" : value >= 50 ? "bg-warning" : "bg-danger")}
                style={{ "--t": t(0.37 + index * 0.02, 0.14), "--w": value / 100 } as React.CSSProperties}
              />
            </span>
            <span className="num text-right">{value}</span>
          </div>
        );
      })}
    </div>
  );
}

function ReportStep() {
  const pieces = (index: number) => ({ "--t": t(0.68 + index * 0.06, 0.08) }) as React.CSSProperties;
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm">
      <div className="story-piece flex items-center gap-2" style={pieces(0)}>
        {SAMPLE.images.logo ? (
          <Image src={SAMPLE.images.logo} alt="" width={28} height={28} className="size-7 rounded object-contain" />
        ) : null}
        <span className="text-sm font-medium">{SAMPLE.business.name}: website report</span>
      </div>
      <div className="story-piece overflow-hidden rounded-md border" style={pieces(1)}>
        <Image src={SAMPLE.images.desktop} alt={`${SAMPLE.business.name}'s current website`} width={640} height={400} sizes="(min-width: 1024px) 420px, 90vw" className="h-28 w-full object-cover object-top" />
      </div>
      <ul className="story-piece flex flex-col gap-1 text-xs" style={pieces(2)}>
        {SAMPLE.issues.slice(0, 3).map((issue) => (
          <li key={issue.title} className="flex items-center gap-2">
            <span className="size-1.5 shrink-0 rounded-full bg-danger" aria-hidden="true" />
            {issue.title}
          </li>
        ))}
      </ul>
      {SAMPLE.images.redesign ? (
        <div className="story-piece flex items-center gap-3 rounded-md border bg-muted/40 p-2" style={pieces(3)}>
          <Image src={SAMPLE.images.redesign} alt={`A redesign preview for ${SAMPLE.business.name}`} width={320} height={200} sizes="120px" className="h-14 w-24 rounded object-cover object-top" />
          <span className="text-xs text-muted-foreground">Redesign preview in their own colors</span>
        </div>
      ) : null}
    </div>
  );
}

/**
 * "From a city to a client in three steps", told as you scroll: the section
 * holds still while the search is typed, the score bars fill and the report
 * assembles from a real sample (a dentist in Leeds). Progress is one CSS
 * variable set from the scroll position; everything else is CSS. With
 * reduced motion, or without scripts, it is three finished panels.
 */
export function HowItWorks({ headingId = "how-heading" }: { headingId?: string } = {}) {
  const visuals = [<SearchStep key="search" />, <ScoreStep key="score" />, <ReportStep key="report" />];
  return (
    <section id="how-it-works" aria-labelledby={headingId} className="border-t">
      <HowItWorksScroll>
        <Container className="story-sticky flex flex-col gap-8 py-12 sm:py-16">
          <SectionHeading id={headingId} eyebrow="How it works" title="From a city to a client in three steps" />
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <ol className="flex flex-col gap-2">
              {STEPS.map((step, index) => (
                <li key={step.title} className="story-step flex gap-4 rounded-xl p-4" data-index={index}>
                  <span className="num text-sm text-brand-text">{String(index + 1).padStart(2, "0")}</span>
                  <div className="flex flex-col gap-1.5">
                    <h3 className="text-lg font-medium">{step.title}</h3>
                    <p className="text-sm text-muted-foreground text-pretty">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="story-visuals relative">
              {visuals.map((visual, index) => (
                <div key={index} className="story-visual" data-index={index}>
                  {visual}
                </div>
              ))}
            </div>
          </div>
        </Container>
      </HowItWorksScroll>
    </section>
  );
}
