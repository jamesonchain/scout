import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ScoreBadge } from "@/components/scores/score-badge";
import { routes } from "@/config/routes";
import { ExampleBadge } from "@/components/marketing/example-badge";
import type { SampleReport } from "@/content/samples";
import { sampleHost } from "@/lib/samples";

/** A real sample report as a card: screenshot, score, and the business it audits. */
export function SampleCard({ sample, priority = false }: { sample: SampleReport; priority?: boolean }) {
  const name = sample.business.name.split(" - ")[0];
  const urgent = sample.issues.filter((i) => i.severity === "critical" || i.severity === "high").length;
  return (
    <article className="group relative flex w-full flex-col overflow-hidden rounded-[10px] border bg-card transition-colors hover:border-foreground/20">
      <div className="relative aspect-[16/10] overflow-hidden border-b bg-muted">
        <Image
          src={sample.images.desktop}
          alt={`${name} homepage before the audit`}
          fill
          sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
          className="object-cover object-top transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none"
          priority={priority}
        />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <h3 className="truncate font-medium">
              <Link href={routes.example(sample.slug)} className="after:absolute after:inset-0 focus-visible:outline-none">
                {name}
              </Link>
            </h3>
            <p className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
              <ExampleBadge />
              <span className="truncate">
                {sample.search.niche} · {sample.business.city ?? sample.search.location}
              </span>
            </p>
          </div>
          <ScoreBadge score={sample.opportunityScore} kind="opportunity" />
        </div>
        <p className="text-sm text-muted-foreground">
          <span className="num text-foreground">{sample.issueCount}</span> issues
          {urgent > 0 ? (
            <>
              , <span className="num text-foreground">{urgent}</span> urgent
            </>
          ) : null}{" "}
          on {sampleHost(sample)}
        </p>
        <span className="mt-auto inline-flex items-center gap-1 text-sm font-medium">
          Read the report
          <ArrowRight
            className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
            aria-hidden="true"
          />
        </span>
      </div>
      <span className="pointer-events-none absolute inset-0 rounded-[10px] ring-ring/50 group-has-[a:focus-visible]:ring-3" aria-hidden="true" />
    </article>
  );
}
