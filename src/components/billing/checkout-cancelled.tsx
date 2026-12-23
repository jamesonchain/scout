import { HomeActions } from "@/components/navigation/home-actions";

/** Shown when someone leaves checkout without paying. Nothing was charged. */
export function CheckoutCancelled() {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-[10px] border bg-card px-4 py-3 text-sm">
      <p role="status" className="text-muted-foreground">
        Checkout cancelled. You weren&rsquo;t charged, and you can pick a plan below whenever you&rsquo;re ready.
      </p>
      <HomeActions signedIn className="justify-start sm:ml-auto" />
    </div>
  );
}
