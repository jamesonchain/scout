import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { GuideSection as Section } from "@/content/guide";
import { cn } from "@/lib/utils";
import { GuideVisual } from "./guide-visual";

/**
 * One part of Scout, explained: what it is for, how it works, when to use
 * it, a picture and a Try it button. "page" sets text and picture side by
 * side on wide screens; "panel" stacks them for the side panel.
 */
export function GuideSectionView({
  section,
  variant = "page",
  priority,
}: {
  section: Section;
  variant?: "page" | "panel";
  priority?: boolean;
}) {
  const page = variant === "page";
  const Heading = page ? "h2" : "h3";
  return (
    <article
      id={page ? section.id : undefined}
      aria-labelledby={`${section.id}-${variant}-title`}
      className={cn("scroll-mt-24", page && "grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start")}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Heading id={`${section.id}-${variant}-title`} className={cn("font-semibold tracking-tight", page ? "text-2xl" : "text-base")}>
            {section.title}
          </Heading>
          <p className={cn("text-pretty", page ? "text-lg text-muted-foreground" : "text-sm text-muted-foreground")}>{section.summary}</p>
        </div>
        <div className={cn("flex flex-col gap-3 text-pretty", page ? "text-[15px] leading-7" : "text-sm leading-6")}>
          {section.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <p className={cn("rounded-md border-l-2 border-brand bg-muted/50 px-3 py-2 text-pretty", page ? "text-sm" : "text-xs")}>
          <span className="font-medium">When to use it: </span>
          {section.when}
        </p>
        <div>
          <Button asChild variant={page ? "outline" : "default"} size={page ? "default" : "sm"}>
            <Link href={section.tryIt.href}>
              Try it: {section.tryIt.label}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
      <GuideVisual visual={section.visual} priority={priority} />
    </article>
  );
}
