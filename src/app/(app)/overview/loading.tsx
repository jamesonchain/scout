import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";

// Its own boundary, so a client navigation into this page shows the skeleton at once.
export default function OverviewLoading() {
  return (
    <Container className="flex flex-col gap-6 py-6 md:gap-8 md:py-8" aria-busy="true">
      <span className="sr-only">Loading dashboard</span>
      <div className="flex flex-col gap-2 border-b pb-6">
        <Skeleton className="h-8 w-64 md:h-6 md:w-48" />
        <Skeleton className="h-4 w-48" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-32 rounded-lg" />)}
      </div>
    </Container>
  );
}
