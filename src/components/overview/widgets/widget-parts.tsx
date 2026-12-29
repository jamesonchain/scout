import { ArrowRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** A widget's headline number with a supporting line. */
export function WidgetStat({ value, hint }: { value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="num text-3xl font-medium tracking-tight md:text-2xl">{value}</div>
      {hint ? <div className="text-xs text-muted-foreground">{hint}</div> : null}
    </div>
  );
}

/** A widget with nothing to show yet, and the one thing that would fill it. */
export function WidgetEmpty({
  icon: Icon,
  text,
  action,
}: {
  icon: LucideIcon;
  text: string;
  action: { href: string; label: string };
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 py-4 text-center">
      <Icon aria-hidden className="size-4 text-muted-foreground" />
      <p className="max-w-56 text-xs text-muted-foreground">{text}</p>
      <WidgetLink href={action.href}>{action.label}</WidgetLink>
    </div>
  );
}

/** A quiet link at the foot of a widget. */
export function WidgetLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 rounded-sm text-xs font-medium text-foreground hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {children}
      <ArrowRight aria-hidden className="size-3" />
    </Link>
  );
}
