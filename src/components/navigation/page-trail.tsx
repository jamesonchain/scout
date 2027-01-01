import { BackLink } from "./back-link";
import { type Crumb, Breadcrumbs } from "./breadcrumbs";

/**
 * The top of a page below the top level: "Back to …" everywhere, plus
 * breadcrumbs on desktop. `back` is the logical parent, used when the
 * visitor did not come from another Scout page.
 */
export function PageTrail({
  back,
  crumbs = [],
  onlyInApp = false,
  className,
}: {
  back: { href: string; label: string };
  crumbs?: Crumb[];
  onlyInApp?: boolean;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
        <BackLink href={back.href} label={back.label} onlyInApp={onlyInApp} className="max-md:hidden" />
        {crumbs.length > 1 ? <span className="hidden h-4 w-px bg-border md:block" aria-hidden="true" /> : null}
        <Breadcrumbs items={crumbs} />
      </div>
    </div>
  );
}
