import { Skeleton } from "@/components/ui/skeleton";

/** Billing placeholder: plan panel, three plan cards and the payment history. */
export default function BillingLoading() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true" aria-label="Loading billing">
      <Skeleton className="h-52 w-full rounded-lg" />
      <div className="flex flex-col gap-4">
        <Skeleton className="h-5 w-24" />
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-72 w-full rounded-[10px]" />
          ))}
        </div>
        <Skeleton className="h-20 w-full rounded-[10px]" />
      </div>
      <div className="flex flex-col gap-4">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-32 w-full rounded-[10px]" />
      </div>
    </div>
  );
}
