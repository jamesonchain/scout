import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";

/** Lead profile placeholder: header, score card, screenshots and side panels. */
export default function LeadLoading() {
  return (
    <Container size="xl" className="flex flex-col gap-8 py-8" aria-busy="true" aria-label="Loading lead">
      <div className="flex flex-col gap-4">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-7 w-72" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-6 rounded-lg border p-6">
            <Skeleton className="size-28 rounded-full" />
            <div className="flex flex-1 flex-col gap-3">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-2 w-full" />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-[1fr_11rem] gap-4">
            <Skeleton className="aspect-[16/10]" />
            <Skeleton className="aspect-[390/844]" />
          </div>
        </div>
        <div className="flex flex-col gap-6">
          <Skeleton className="h-40" />
          <Skeleton className="h-48" />
        </div>
      </div>
    </Container>
  );
}
