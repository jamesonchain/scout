"use client";

import { ExternalLink } from "lucide-react";
import { useActionState } from "react";
import { billingPortalAction } from "@/app/(app)/settings/billing-actions";
import { SubmitButton } from "@/components/forms/submit-button";
import { useActionToast } from "@/hooks/use-action-toast";

/** Opens the payment provider's portal to change the card, cancel or get invoices. */
export function PortalButton({ label = "Manage subscription" }: { label?: string }) {
  const [state, action] = useActionState(() => billingPortalAction(), null);
  useActionToast(state);
  return (
    <form action={action}>
      <SubmitButton size="sm" variant="outline">
        {label}
        <ExternalLink aria-hidden="true" />
      </SubmitButton>
    </form>
  );
}
