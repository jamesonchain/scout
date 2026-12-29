import { cn } from "@/lib/utils";

export type IllustrationKind = "search" | "leads" | "pipeline" | "reports";

/**
 * Small line drawings for empty screens, in the app's own colors: zinc lines
 * with one accent. Decorative only; the empty state's title says the rest.
 */
export function EmptyIllustration({ kind, className }: { kind: IllustrationKind; className?: string }) {
  return (
    <svg
      viewBox="0 0 160 96"
      aria-hidden="true"
      focusable="false"
      className={cn("h-24 w-40 text-muted-foreground", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {kind === "search" ? <SearchDrawing /> : null}
      {kind === "leads" ? <LeadsDrawing /> : null}
      {kind === "pipeline" ? <PipelineDrawing /> : null}
      {kind === "reports" ? <ReportsDrawing /> : null}
    </svg>
  );
}

/** A folded map with streets, a dropped pin and a radar ring around it. */
function SearchDrawing() {
  return (
    <>
      <path d="M20 22 52 12l40 10 48-10v62l-48 10-40-10-32 10z" className="fill-muted/60" />
      <path d="M52 12v62M92 22v62" strokeOpacity="0.5" />
      <path d="M28 52c14-6 26 4 40-2s30-14 44-6 18 6 24 4" strokeOpacity="0.35" strokeDasharray="3 4" />
      <circle cx="98" cy="44" r="22" className="stroke-brand" strokeOpacity="0.35" />
      <circle cx="98" cy="44" r="12" className="stroke-brand" strokeOpacity="0.6" />
      <path d="M98 50c-6-7-9-11-9-15a9 9 0 0 1 18 0c0 4-3 8-9 15z" className="fill-brand stroke-brand" />
      <circle cx="98" cy="35" r="3" className="fill-background" stroke="none" />
      <circle cx="40" cy="36" r="2.5" className="fill-current" stroke="none" fillOpacity="0.45" />
      <circle cx="124" cy="62" r="2.5" className="fill-current" stroke="none" fillOpacity="0.45" />
      <circle cx="68" cy="66" r="2.5" className="fill-current" stroke="none" fillOpacity="0.45" />
    </>
  );
}

/** A short list of businesses, one of them picked out with a score. */
function LeadsDrawing() {
  return (
    <>
      <rect x="22" y="14" width="116" height="68" rx="8" className="fill-muted/60" />
      {[30, 50, 70].map((y, i) => (
        <g key={y} strokeOpacity={i === 1 ? 1 : 0.5}>
          <circle cx="38" cy={y - 2} r="5" />
          <path d={`M50 ${y - 4}h44M50 ${y + 1}h28`} strokeOpacity={i === 1 ? 0.8 : 0.4} />
        </g>
      ))}
      <rect x="106" y="40" width="22" height="16" rx="8" className="fill-brand/15 stroke-brand" />
      <path d="M112 48h10" className="stroke-brand" strokeWidth="2" />
    </>
  );
}

/** Three board columns, with a card on its way into the last one. */
function PipelineDrawing() {
  return (
    <>
      {[18, 62, 106].map((x) => (
        <rect key={x} x={x} y="12" width="36" height="72" rx="6" className="fill-muted/60" strokeOpacity="0.5" />
      ))}
      <rect x="23" y="20" width="26" height="14" rx="3" strokeOpacity="0.6" />
      <rect x="23" y="38" width="26" height="14" rx="3" strokeOpacity="0.6" />
      <rect x="67" y="20" width="26" height="14" rx="3" strokeOpacity="0.6" />
      <rect x="104" y="30" width="28" height="16" rx="3" className="fill-background stroke-brand" transform="rotate(-6 118 38)" />
      <path d="M94 54c6 4 10 4 14 0" className="stroke-brand" strokeOpacity="0.6" strokeDasharray="2 3" />
    </>
  );
}

/** A report page with a score ring and bars. */
function ReportsDrawing() {
  return (
    <>
      <path d="M50 8h46l16 16v64H50z" className="fill-muted/60" />
      <path d="M96 8v16h16" strokeOpacity="0.6" />
      <circle cx="68" cy="36" r="9" strokeOpacity="0.4" />
      <path d="M68 27a9 9 0 0 1 8.5 12" className="stroke-brand" strokeWidth="2.5" />
      <path d="M84 32h18M84 40h12" strokeOpacity="0.5" />
      <path d="M60 58h42M60 66h30M60 74h36" strokeOpacity="0.35" />
    </>
  );
}
