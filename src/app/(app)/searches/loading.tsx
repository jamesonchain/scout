import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";

// Its own boundary, so a client navigation into this page shows the skeleton at once.
export default function SearchesLoading() {
  return <Container className="flex flex-col gap-8 py-8" aria-busy="true"><span className="sr-only">Loading searches</span><div className="flex items-end justify-between border-b pb-6"><div className="flex flex-col gap-2"><Skeleton className="h-6 w-32" /><Skeleton className="h-4 w-72" /></div><Skeleton className="h-10 w-32" /></div><div className="flex flex-col divide-y rounded-lg border">{Array.from({ length: 6 }, (_, i) => <div key={i} className="flex min-h-16 items-center gap-4 px-4"><Skeleton className="size-8 rounded-md" /><div className="flex flex-1 flex-col gap-2"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-3 w-1/2" /></div><Skeleton className="h-6 w-20" /></div>)}</div></Container>;
}
