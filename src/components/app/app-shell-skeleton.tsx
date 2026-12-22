import { ListSkeleton } from "@/components/states/list-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

/** Shell-shaped placeholder shown while the session and workspace load. */
export function AppShellSkeleton() {
  return (
    <div className="flex min-h-svh" aria-busy="true">
      <span className="sr-only">Loading Scout</span>
      <div className="hidden w-60 shrink-0 flex-col gap-4 border-r bg-sidebar p-3 md:flex">
        <div className="flex items-center gap-2 p-1">
          <Skeleton className="size-6" />
          <Skeleton className="h-4 w-28" />
        </div>
        <div className="flex flex-col gap-2 pt-2">
          <Skeleton className="h-7 w-full" />
          <Skeleton className="h-7 w-full" />
        </div>
      </div>
      <div className="flex flex-1 flex-col">
        <div className="flex h-12 items-center gap-2 border-b px-3">
          <Skeleton className="size-7" />
          <Skeleton className="h-8 w-64" />
          <Skeleton className="ml-auto h-8 w-24" />
          <Skeleton className="size-8 rounded-full" />
        </div>
        <div className="mx-auto w-full max-w-6xl p-6">
          <ListSkeleton />
        </div>
      </div>
    </div>
  );
}
