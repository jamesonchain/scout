"use client";

import { RotateCw } from "lucide-react";
import { type ComponentProps, useTransition } from "react";
import { toast } from "sonner";
import { rerunSearchAction } from "@/app/(app)/searches/actions";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

/** Starts a new search with the same niche, location and radius. */
export function RerunSearchButton({
  searchId,
  children = "Run again",
  ...props
}: { searchId: string } & ComponentProps<typeof Button>) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      {...props}
      disabled={pending || props.disabled}
      onClick={() =>
        startTransition(async () => {
          const result = await rerunSearchAction(searchId);
          if (result && !result.ok && result.error) toast.error(result.error);
        })
      }
    >
      {pending ? <Spinner /> : <RotateCw aria-hidden="true" />}
      {children}
    </Button>
  );
}
