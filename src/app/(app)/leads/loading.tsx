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
      <div className="overflow-hidden rounded-lg border">
        <Skeleton className="h-9 rounded-none" />
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex h-12 items-center gap-6 border-t px-3">
            <Skeleton className="size-4" />
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-5 w-10" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    </Container>
  );
}
