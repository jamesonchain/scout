"use client";

import { Radar } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ComponentProps, useTransition } from "react";
import { toast } from "sonner";
import { scanLeadsAction } from "@/app/(app)/leads/actions";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { routes } from "@/config/routes";

/** Scans one or more leads' websites, then refreshes to show progress. */
export function ScanLeadButton({
  leadIds,
  children = "Scan",
  ...props
}: { leadIds: string[] } & ComponentProps<typeof Button>) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      size="sm"
      {...props}
      disabled={pending || leadIds.length === 0 || props.disabled}
      onClick={() =>
        startTransition(async () => {
          const result = await scanLeadsAction(leadIds);
          if (!result.ok) {
            toast.error(result.error ?? "Could not start the scan.", {
              action:
                result.code === "no_credits"
                  ? { label: "Buy credits", onClick: () => router.push(routes.settingsBilling) }
                  : undefined,
            });
            return;
          }
          if (leadIds.length > 1 && result.message) toast.success(result.message);
          router.refresh();
        })
      }
    >
      {pending ? <Spinner /> : <Radar aria-hidden="true" />}
      {children}
    </Button>
  );
}
