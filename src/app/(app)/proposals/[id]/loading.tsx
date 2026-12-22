import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";

/** Proposal builder placeholder. */
export default function ProposalLoading() {
  return (
    <Container size="lg" className="flex flex-col gap-8 py-8" aria-busy="true" aria-label="Loading proposal">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-7 w-80 max-w-full" />
      </div>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="flex flex-col gap-6">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-24 w-full" />
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-48 w-full rounded-lg" />
      </div>
    </Container>
  );
}
