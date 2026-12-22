import { ListSkeleton } from "@/components/states/list-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

/** Loading placeholder for a standard app page: header, stat row, list. */
export function PageSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8" aria-busy="true">
      <span className="sr-only">Loading</span>
      <div className="flex flex-col gap-2 border-b pb-6">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24 rounded-lg" />
        ))}
      </div>
      <ListSkeleton rows={4} />
    </div>
  );
}
