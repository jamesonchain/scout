"use client";

import { Radar } from "lucide-react";
import { type ComponentProps, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { scanLeadsAction } from "@/app/(app)/leads/actions";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { UpgradeSheet } from "@/components/billing/upgrade-sheet";
import { track } from "@/lib/analytics";

/** Scans one or more leads' websites, then refreshes to show progress. */
export function ScanLeadButton({
  leadIds,
  children = "Scan",
  ...props
}: { leadIds: string[] } & ComponentProps<typeof Button>) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  return (
    <>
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
                  ? { label: "See plans", onClick: () => { track("upgrade_clicked", { source: "out_of_credits" }); setUpgradeOpen(true); } }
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
      <UpgradeSheet open={upgradeOpen} onOpenChange={setUpgradeOpen} />
    </>
  );
}
