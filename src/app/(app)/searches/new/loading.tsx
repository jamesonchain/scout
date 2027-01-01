import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";

// Its own boundary, so a client navigation into this page shows the skeleton at once.
export default function SearchesNewLoading() {
  return <Container size="sm" className="flex flex-col gap-8 py-8" aria-busy="true"><span className="sr-only">Loading new search</span><div className="flex flex-col gap-4"><Skeleton className="h-4 w-24" /><div className="flex flex-col gap-2 border-b pb-6"><Skeleton className="h-6 w-40" /><Skeleton className="h-4 w-80 max-w-full" /></div></div><div className="flex flex-col gap-6 rounded-lg border bg-card p-6"><Skeleton className="h-4 w-20" /><Skeleton className="h-12 w-full" /><div className="flex gap-2"><Skeleton className="h-7 w-20" /><Skeleton className="h-7 w-24" /><Skeleton className="h-7 w-20" /></div><div className="grid gap-6 sm:grid-cols-[1fr_10rem]"><Skeleton className="h-12 w-full" /><Skeleton className="h-12 w-full" /></div><div className="flex justify-between border-t pt-6"><Skeleton className="h-4 w-48" /><Skeleton className="h-11 w-40" /></div></div></Container>;
}
