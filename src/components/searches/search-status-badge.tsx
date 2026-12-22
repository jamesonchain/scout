import type { JobStatus } from "@/db/schema/searches";
import { cn } from "@/lib/utils";

const styles: Record<JobStatus, { label: string; dot: string }> = {
  queued: { label: "Queued", dot: "bg-muted-foreground" },
  running: { label: "Running", dot: "bg-brand animate-pulse" },
  completed: { label: "Completed", dot: "bg-success" },
  failed: { label: "Failed", dot: "bg-danger" },
};

export function SearchStatusBadge({ status, className }: { status: JobStatus; className?: string }) {
  const style = styles[status];
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-md border px-2 text-xs font-medium",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", style.dot)} aria-hidden="true" />
      {style.label}
    </span>
  );
}
