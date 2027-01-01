import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";

/** Leads table placeholder: header, toolbar and rows. */
export default function LeadsLoading() {
  return (
    <Container size="xl" className="flex flex-col gap-8 py-8" aria-busy="true" aria-label="Loading leads">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-7 w-24" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-8 w-24" />
      </div>
      <div className="flex flex-col gap-3 md:hidden">{Array.from({ length: 6 }, (_, i) => <div key={i} className="flex flex-col gap-3 rounded-xl border bg-card p-4"><div className="flex gap-3"><Skeleton className="size-11 rounded-full" /><div className="flex flex-1 flex-col gap-2"><Skeleton className="h-5 w-2/3" /><Skeleton className="h-4 w-1/3" /></div></div><Skeleton className="h-11 w-full" /></div>)}</div>
      <div className="hidden overflow-hidden rounded-lg border md:block"><Skeleton className="h-9 rounded-none" />{Array.from({ length: 8 }, (_, i) => <div key={i} className="flex h-12 items-center gap-6 border-t px-3"><Skeleton className="size-4" /><Skeleton className="h-4 w-48" /><Skeleton className="h-5 w-10" /><Skeleton className="h-4 w-24" /><Skeleton className="h-4 w-20" /></div>)}</div>
    </Container>
  );
}
