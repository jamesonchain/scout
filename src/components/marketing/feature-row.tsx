import { Check } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ProductShot } from "@/components/marketing/product-shot";
import { RevealGroup, RevealItem } from "@/components/motion/reveal";
import { routes } from "@/config/routes";
import { DEMO_SAMPLE } from "@/content/samples";
import type { Feature } from "@/content/features";
import { cn } from "@/lib/utils";

function ReportVisual({ alt }: { alt: string }) {
  if (!DEMO_SAMPLE.images.redesign) return null;
  return (
    <figure className="flex flex-col gap-2">
      <div className="overflow-hidden rounded-[10px] border bg-card shadow-sm">
        <Image
          src={DEMO_SAMPLE.images.redesign}
          alt={alt}
          width={1440}
          height={900}
          sizes="(min-width: 1024px) 720px, 100vw"
          className="h-auto w-full"
        />
      </div>
      <figcaption className="text-xs text-muted-foreground">
        Drawn by Scout for {DEMO_SAMPLE.business.name}.{" "}
        <Link href={routes.example(DEMO_SAMPLE.slug)} className="underline underline-offset-4 hover:text-foreground">
          See the full report
        </Link>
      </figcaption>
    </figure>
  );
}

/** One feature: copy on one side, a real screenshot on the other, alternating down the page. */
export function FeatureRow({ feature, flip = false, as: Heading = "h2" }: { feature: Feature; flip?: boolean; as?: "h2" | "h3" }) {
  return (
    <RevealGroup
      as="section"
      aria-labelledby={`feature-${feature.id}`}
      className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16"
    >
      <RevealItem className={cn("flex flex-col gap-5", flip && "lg:order-2")}>
        <p className="text-sm font-medium text-brand-text">{feature.eyebrow}</p>
        <Heading id={`feature-${feature.id}`} className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          {feature.title}
        </Heading>
        <p className="text-muted-foreground text-pretty">{feature.description}</p>
        <ul className="flex flex-col gap-2.5 text-sm">
          {feature.points.map((point) => (
            <li key={point} className="flex items-start gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
              {point}
            </li>
          ))}
        </ul>
      </RevealItem>
      <RevealItem className={cn(flip && "lg:order-1")}>
        {feature.visual === "report" ? (
          <ReportVisual alt={feature.visualAlt} />
        ) : (
          <ProductShot screen={feature.visual} alt={feature.visualAlt} />
        )}
      </RevealItem>
    </RevealGroup>
  );
}
