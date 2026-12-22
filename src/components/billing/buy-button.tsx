"use client";

import { useActionState, type ComponentProps } from "react";
import { checkoutAction } from "@/app/(app)/settings/billing-actions";
import { SubmitButton } from "@/components/forms/submit-button";
import type { PaidPlanId } from "@/config/billing";
import { useActionToast } from "@/hooks/use-action-toast";

/** Starts checkout for a plan; the server redirects to the payment page. */
export function BuyButton({
  planId,
  children,
  ...props
}: { planId: PaidPlanId } & Omit<ComponentProps<typeof SubmitButton>, "type">) {
  const [state, action] = useActionState(() => checkoutAction(planId), null);
  useActionToast(state);
  return (
    <form action={action}>
      <SubmitButton {...props}>{children}</SubmitButton>
    </form>
  );
}
