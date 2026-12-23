import { Logo } from "@/components/brand/logo";
import { ListSkeleton } from "@/components/states/list-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

/** Shell-shaped placeholder shown while the session and workspace load. */
export function AppShellSkeleton() {
  return (
    <div className="flex min-h-svh" aria-busy="true">
      <span className="sr-only">Loading Scout</span>
      <div className="hidden w-60 shrink-0 flex-col gap-4 border-r bg-sidebar p-3 md:flex">
        {/* The logo is known before anything loads, so it shows straight away. */}
        <div className="flex h-8 items-center px-2">
          <Logo size={20} />
        </div>
        <Skeleton className="h-12 w-full" />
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
