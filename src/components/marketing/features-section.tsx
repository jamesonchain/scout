import { ArrowRight, AtSign, Globe, Mail, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Container } from "@/components/layout/container";
import { BentoGrid } from "@/components/marketing/bento-grid";
import { PipelineDemo } from "@/components/marketing/pipeline-demo";
import { SectionHeading } from "@/components/marketing/section-heading";
import { Reveal } from "@/components/motion/reveal";
import { routes } from "@/config/routes";
import { SCORE_CATEGORIES } from "@/config/score-categories";
import { FEATURES, MORE_FEATURES } from "@/content/features";
import { getSample, SAMPLES } from "@/content/samples";
import { cn } from "@/lib/utils";

const PORTLAND = getSample("shedevr-dessert-elegance-cafe-patisserie-portland")!;
const TULSA = getSample("southwood-home-and-garden-tulsa")!;

const vars = (values: Record<string, string | number>) => values as CSSProperties;

/** Pins dropping onto a small map, again and again. */
function FindDemo() {
  const spots = [
    [18, 30],
    [36, 62],
    [52, 24],
    [64, 70],
    [78, 40],
    [44, 46],
  ];
  return (
    <div className="relative h-36 overflow-hidden rounded-lg bg-zinc-950" aria-hidden="true">
      <svg viewBox="0 0 300 120" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <g stroke="rgb(63 63 70)" strokeWidth="1.5" fill="none">
          <path d="M0 30 L300 40 M0 80 L300 70 M70 0 L90 120 M170 0 L160 120 M240 0 L250 120" />
        </g>
        <path d="M-10 100 C 80 60, 160 120, 310 70" fill="none" stroke="rgb(37 99 235 / 0.3)" strokeWidth="9" />
      </svg>
      {spots.map(([x, y], index) => (
        <span
          key={index}
          className={cn("demo-pin absolute", index === 5 && "demo-pin-found")}
          style={vars({ left: `${x}%`, top: `${y}%`, "--i": index })}
        />
      ))}
    </div>
  );
}

/** The kinds of contact Scout finds, appearing one by one. */
function ContactsDemo() {
  const rows = [
    { icon: Mail, label: "Email from their contact page" },
    { icon: Phone, label: "Phone from their map listing" },
    { icon: MessageCircle, label: "WhatsApp number" },
    { icon: AtSign, label: "Instagram and Facebook pages" },
    { icon: Globe, label: "Contact form" },
  ];
  return (
    <ul className="flex flex-col gap-1.5" aria-hidden="true">
      {rows.map((row, index) => (
        <li key={row.label} className="demo-row flex items-center gap-2 rounded-md border bg-background px-2.5 py-1.5 text-xs" style={vars({ "--i": index })}>
          <row.icon className="size-3.5 text-brand-text" />
          {row.label}
        </li>
      ))}
    </ul>
  );
}

/** A real sample's bars filling up. */
function AuditDemo() {
  const bars = (["speed", "seo", "conversion", "trust"] as const).map((key) => ({ key, value: PORTLAND.categoryScores[key] ?? 0 }));
  return (
    <div className="flex flex-col gap-2" aria-hidden="true">
      {bars.map((bar, index) => (
        <div key={bar.key} className="grid grid-cols-[5.5rem_1fr_1.75rem] items-center gap-2 text-xs">
          <span className="text-muted-foreground">{SCORE_CATEGORIES[bar.key].label}</span>
          <span className="h-1.5 overflow-hidden rounded-full bg-muted">
            <span
              className={cn("demo-bar block h-full w-full rounded-full", bar.value >= 80 ? "bg-success" : bar.value >= 50 ? "bg-warning" : "bg-danger")}
              style={vars({ "--w": bar.value / 100, "--i": index })}
            />
          </span>
          <span className="num text-right">{bar.value}</span>
        </div>
      ))}
    </div>
  );
}

/** A report frame that takes on each sample business's own colors in turn. */
function ReportDemo() {
  const [c1, c2, c3] = SAMPLES.map((sample) => sample.theme.primary);
  return (
    <div className="overflow-hidden rounded-lg border bg-background" aria-hidden="true">
      <div className="demo-theme h-8" style={vars({ "--c1": c1!, "--c2": c2!, "--c3": c3! })} />
      <div className="flex items-center gap-3 p-3">
        <span className="demo-theme-ring size-10 shrink-0 rounded-full border-4" style={vars({ "--c1": c1!, "--c2": c2!, "--c3": c3! })} />
        <div className="flex flex-1 flex-col gap-1.5">
          <span className="h-2 w-3/4 rounded bg-muted" />
          <span className="h-2 w-1/2 rounded bg-muted" />
        </div>
      </div>
    </div>
  );
}

/** The opening line of a pitch Scout wrote for a sample business, typed into a chat bubble. */
function PitchDemo() {
  const opener = TULSA.outreach?.friendly.split("\n").find((line) => line.startsWith("I ")) ?? "";
  return (
    <div className="flex flex-col gap-2" aria-hidden="true">
      <div className="ml-auto max-w-[92%] rounded-xl rounded-br-sm bg-[#d9fdd3] px-3 py-2 text-xs text-zinc-900 dark:bg-[#005c4b] dark:text-zinc-50">
        {`${opener.split(". ")[0]}.`.split(" ").map((word, index) => (
          <span key={index}>
            <span className="demo-word" style={vars({ "--i": index })}>
              {word}
            </span>{" "}
          </span>
        ))}
      </div>
      <span className="ml-auto text-[10px] text-muted-foreground">Sent from your own WhatsApp</span>
    </div>
  );
}

function Card({ eyebrow, title, className, children }: { eyebrow: string; title: string; className?: string; children: ReactNode }) {
  return (
    <article data-bento-card className={cn("bento-card group relative flex flex-col gap-4 overflow-hidden rounded-2xl border bg-card p-5", className)}>
      <div className="relative flex flex-col gap-1">
        <p className="text-xs font-medium text-brand-text">{eyebrow}</p>
        <h3 className="font-medium text-pretty">{title}</h3>
      </div>
      <div className="relative mt-auto">{children}</div>
    </article>
  );
}

/**
 * The product in six cards, each with a small looping demo of what it does:
 * pins dropping, contacts appearing, bars filling, a report taking on a
 * business's colors, a pitch typing and a deal moving to won. Titles come
 * from the features content; the demos use real sample reports.
 */
export function FeaturesSection({
  headingId = "features-heading",
  linkToFeatures = true,
}: { headingId?: string; linkToFeatures?: boolean } = {}) {
  const byId = Object.fromEntries(FEATURES.map((feature) => [feature.id, feature]));
  const demos: { id: string; span: string; demo: ReactNode }[] = [
    { id: "find", span: "lg:col-span-4", demo: <FindDemo /> },
    { id: "contacts", span: "lg:col-span-2", demo: <ContactsDemo /> },
    { id: "audit", span: "lg:col-span-2", demo: <AuditDemo /> },
    { id: "report", span: "lg:col-span-2", demo: <ReportDemo /> },
    { id: "pitch", span: "lg:col-span-2", demo: <PitchDemo /> },
    { id: "close", span: "lg:col-span-4", demo: <PipelineDemo business={TULSA.business.name} /> },
  ];

  return (
    <section id="features" aria-labelledby={headingId} className="border-t">
      <Container className="flex flex-col gap-12 py-16 sm:py-24">
        <Reveal>
          <SectionHeading
            id={headingId}
            eyebrow="The product"
            title="Everything between “who should I pitch?” and “they said yes”"
            description="One workspace for finding leads, proving what is wrong with their site, and following up until the deal closes."
          />
        </Reveal>
        <BentoGrid className="bento grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {demos.map(({ id, span, demo }) => {
            const feature = byId[id];
            if (!feature) return null;
            return (
              <Card key={id} eyebrow={feature.eyebrow} title={feature.title} className={span}>
                {demo}
              </Card>
            );
          })}
          <Card eyebrow="And more" title="Built for the whole job" className="lg:col-span-2">
            <ul className="flex flex-wrap gap-1.5">
              {MORE_FEATURES.slice(0, 6).map((feature) => (
                <li key={feature.title} className="rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground">
                  {feature.title}
                </li>
              ))}
            </ul>
          </Card>
        </BentoGrid>
        {linkToFeatures ? (
          <Link
            href={routes.features}
            className="inline-flex items-center gap-1 self-start text-sm font-medium underline-offset-4 hover:underline"
          >
            See every feature <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        ) : null}
      </Container>
    </section>
  );
}
