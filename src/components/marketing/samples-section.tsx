import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { ExampleBadge } from "@/components/marketing/example-badge";
import { SectionHeading } from "@/components/marketing/section-heading";
import { Reveal } from "@/components/motion/reveal";
import { BeforeAfterSlider } from "@/components/reports/before-after-slider";
import { HealthRing } from "@/components/reports/health-ring";
import { Button } from "@/components/ui/button";
import { getPlan } from "@/config/plans";
import { routes } from "@/config/routes";
import { DEMO_SAMPLE, SAMPLES, type SampleReport } from "@/content/samples";
import { websiteHealth } from "@/lib/scores/website-health";

/** One sample report as a page in the deck: their logo and colors, health, screenshot and top findings. */
function ReportPage({ sample }: { sample: SampleReport }) {
  const name = sample.business.name.split(" - ")[0]!;
  const health = websiteHealth(sample.categoryScores) ?? 0;
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border bg-card shadow-xl shadow-zinc-950/10">
      <div className="h-1.5" style={{ backgroundColor: sample.theme.primary }} />
      <div className="flex items-center justify-between gap-3 p-4 pb-3">
        <div className="flex min-w-0 items-center gap-2">
          {sample.images.logo ? (
            <Image src={sample.images.logo} alt="" width={28} height={28} className="size-7 shrink-0 rounded object-contain" />
          ) : null}
          <div className="min-w-0">
            <h3 className="truncate text-sm font-medium">
              <Link href={routes.example(sample.slug)} className="after:absolute after:inset-0 focus-visible:outline-none">
                {name}
              </Link>
            </h3>
            <p className="truncate text-xs text-muted-foreground">Website report · {sample.business.city}</p>
          </div>
        </div>
        <HealthRing score={health} size={44} />
      </div>
      <div className="relative mx-4 aspect-[16/10] overflow-hidden rounded-md border bg-muted">
        <Image src={sample.images.desktop} alt="" fill sizes="(min-width: 1024px) 320px, 70vw" className="object-cover object-top" />
      </div>
      <ul className="flex flex-col gap-1 p-4 text-xs">
        {sample.issues.slice(0, 3).map((issue) => (
          <li key={issue.title} className="flex items-center gap-2">
            <span className="size-1.5 shrink-0 rounded-full bg-danger" aria-hidden="true" />
            <span className="truncate">{issue.title}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}

/**
 * Drag between one real business's site today and Scout's redesign preview
 * of it, labelled Example, ending in the free leads offer.
 */
export function RedesignShowcase() {
  const demoName = DEMO_SAMPLE.business.name.split(" - ")[0]!;
  return (
    <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
      <BeforeAfterSlider
        beforeSrc={DEMO_SAMPLE.images.desktop}
        afterSrc={DEMO_SAMPLE.images.redesign ?? DEMO_SAMPLE.images.desktop}
        beforeLabel="Their site today"
        afterLabel="Scout's redesign preview"
        accent={DEMO_SAMPLE.theme.primary}
        className="rounded-xl border shadow-lg"
      />
      <div className="flex flex-col gap-4">
        <ExampleBadge className="w-fit" />
        <h3 className="text-2xl font-semibold tracking-tight text-balance">Drag to see {demoName} today, and after.</h3>
        <p className="text-muted-foreground text-pretty">
          Every report ends with a redesign preview of the business&apos;s homepage in its own colors, so the owner sees
          what they would get before you ask for anything.
        </p>
        <Button asChild variant="brand" className="w-fit active:scale-[0.97]">
          <Link href={routes.signup}>
            Get your {getPlan("trial").credits} free leads <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

/**
 * Real reports Scout made on real businesses, fanned out like a deck that
 * spreads on hover and as it scrolls into view, with a soft reflection;
 * then a slider between one business's site today and its redesign
 * preview. Each page opens the full sample report.
 */
export function SamplesSection() {
  const deck = SAMPLES.slice(0, 3);
  return (
    <section id="examples" aria-labelledby="samples-heading" className="overflow-hidden border-t">
      <Container className="flex flex-col gap-14 py-16 md:py-24">
        <Reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            id="samples-heading"
            eyebrow="Sample reports"
            title="What your prospects will see"
            description="Real reports from real Scout searches, each in the business's own colors. Open one to see the page a business owner gets."
          />
          <Link
            href={routes.examples}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
          >
            All sample reports <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Reveal>

        <ul className="deck group/deck relative mx-auto mb-16 grid h-[24rem] w-full max-w-4xl place-items-center sm:mb-24 sm:h-[26rem]" aria-label="Sample reports">
          {deck.map((sample, index) => (
            <li key={sample.slug} className="deck-card relative w-[min(19rem,80vw)]" data-index={index - 1}>
              <ReportPage sample={sample} />
            </li>
          ))}
        </ul>

        <RedesignShowcase />
      </Container>
    </section>
  );
}
