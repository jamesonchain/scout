"use client";

import { ChevronsDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { loadMoreSearchAction } from "@/app/(app)/searches/actions";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

/** Searches the next part of the area and adds what it finds to this search. */
export function LoadMoreButton({ searchId, tilesLeft }: { searchId: string; tilesLeft: number }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <div className="flex flex-col items-center gap-2 py-2">
      <Button
        variant="outline"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await loadMoreSearchAction(searchId);
            if (!result.ok) {
              if (result.error) toast.error(result.error);
              return;
            }
            router.refresh();
          })
        }
      >
        {pending ? <Spinner /> : <ChevronsDown aria-hidden="true" />}
        Load more businesses
      </Button>
      <p className="text-xs text-muted-foreground">
        <span className="num">{tilesLeft}</span> {tilesLeft === 1 ? "part" : "parts"} of the area left to search,
        nearest first. Finding businesses is free.
      </p>
    </div>
  );
}
