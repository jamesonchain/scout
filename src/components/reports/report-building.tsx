/**
 * What shows while a report is being put together: a page drawing itself
 * and the parts that go into it. CSS only; with reduced motion it simply
 * fades in.
 */
export function ReportBuilding() {
  return (
    <div role="status" className="page-in flex items-center gap-4 rounded-md border bg-muted/30 p-3">
      <div aria-hidden="true" className="flex h-16 w-12 shrink-0 flex-col gap-1.5 rounded-sm border bg-background p-1.5 shadow-xs">
        <span className="report-build-line h-1.5 w-2/3 rounded-full bg-brand" />
        <span className="report-build-line h-1 w-full rounded-full bg-muted-foreground/40" />
        <span className="report-build-line h-1 w-5/6 rounded-full bg-muted-foreground/40" />
        <span className="report-build-line mt-auto h-3 w-full rounded-[2px] bg-muted-foreground/20" />
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-sm font-medium">Building your report…</p>
        <ul className="stagger-in text-xs text-muted-foreground">
          <li>Score and top issues</li>
          <li>Screenshots and brand colors</li>
          <li>A shareable link and a PDF</li>
        </ul>
      </div>
    </div>
  );
}
