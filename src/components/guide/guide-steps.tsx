import { GUIDE_STEPS } from "@/content/guide";

/**
 * Search, Scan, Contact, Pitch, Track, Win: the journey through Scout, each
 * step linking to the part of the guide that explains it. `base` is the
 * page the sections live on, so the links also work from a side panel.
 */
export function GuideSteps({ base = "" }: { base?: string }) {
  return (
    <ol aria-label="How Scout works, step by step" className="grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border bg-border sm:grid-cols-3 lg:grid-cols-6">
      {GUIDE_STEPS.map((step, index) => (
        <li key={step.label} className="bg-card">
          <a
            href={`${base}#${step.section}`}
            className="group flex h-full flex-col gap-1.5 p-4 transition-colors hover:bg-muted/60 focus-visible:relative focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <span className="flex items-center gap-2 text-sm font-medium">
              <span
                aria-hidden="true"
                className="flex size-6 items-center justify-center rounded-full border text-xs tabular-nums text-muted-foreground transition-colors group-hover:border-brand group-hover:text-brand"
              >
                {index + 1}
              </span>
              {step.label}
            </span>
            <span className="text-xs text-muted-foreground text-pretty">{step.text}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}
