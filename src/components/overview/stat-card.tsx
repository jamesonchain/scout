import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Headline number with a label and an optional supporting line. */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: LucideIcon;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-5 md:rounded-lg md:p-4">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{label}</span>
        <Icon className="size-4" aria-hidden="true" />
      </div>
      <div className="num text-3xl font-medium tracking-tight md:text-2xl">{value}</div>
      {hint ? <div className="text-xs text-muted-foreground">{hint}</div> : null}
    </div>
  );
}
