import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";

/** Pipeline placeholder: header, totals and seven columns of cards. */
export default function PipelineLoading() {
  return (
    <Container size="xl" className="flex flex-col gap-6 py-8" aria-busy="true" aria-label="Loading pipeline">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-7 w-28" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="flex gap-8">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-5 w-28" />
      </div>
      <div className="flex gap-3 overflow-hidden">
        {Array.from({ length: 7 }, (_, column) => (
          <div key={column} className="flex w-72 shrink-0 flex-col gap-2 rounded-lg border bg-muted/30 p-2">
            <Skeleton className="m-1 h-5 w-24" />
            {Array.from({ length: Math.max(1, 3 - (column % 3)) }, (_, card) => (
              <Skeleton key={card} className="h-24 w-full rounded-lg" />
            ))}
          </div>
        ))}
      </div>
    </Container>
  );
}
