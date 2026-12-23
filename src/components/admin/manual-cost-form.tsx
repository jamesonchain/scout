"use client";

import { useActionState, useEffect, useRef } from "react";
import { addCostAction } from "@/app/(app)/admin/costs/actions";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { SettingsSection } from "@/components/settings/settings-section";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MANUAL_COST_CATEGORIES, MANUAL_COST_LABELS, PROFIT_WINDOW_START } from "@/config/admin";
import { useActionToast } from "@/hooks/use-action-toast";

/** Adds a cost paid outside the app (ads, marketing, tools) so net profit is complete. */
export function ManualCostForm({ today }: { today: string }) {
  const [state, action] = useActionState(addCostAction, null);
  useActionToast(state);
  const formRef = useRef<HTMLFormElement>(null);
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form noValidate action={action} ref={formRef}>
      <SettingsSection
        title="Add a cost"
        description="Anything paid outside the app: ads, marketing, tools, hosting. It counts against net profit for the day you pick."
        footer={<SubmitButton size="sm">Add cost</SubmitButton>}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="cost-date" label="Date paid" error={errors.incurredOn}>
            <Input
              id="cost-date"
              name="incurredOn"
              type="date"
              defaultValue={today}
              min={PROFIT_WINDOW_START}
              max={today}
              aria-invalid={errors.incurredOn ? true : undefined}
              aria-describedby="cost-date-error"
            />
          </FormField>
          <FormField id="cost-category" label="Category" error={errors.category}>
            <Select name="category" defaultValue="ads">
              <SelectTrigger id="cost-category" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MANUAL_COST_CATEGORIES.map((category) => (
                  <SelectItem key={category} value={category}>
                    {MANUAL_COST_LABELS[category]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField id="cost-description" label="What it was for" error={errors.description}>
            <Input
              id="cost-description"
              name="description"
              maxLength={200}
              placeholder="Launch week ads"
              aria-invalid={errors.description ? true : undefined}
              aria-describedby="cost-description-error"
            />
          </FormField>
          <FormField id="cost-amount" label="Amount (USD)" error={errors.amount}>
            <Input
              id="cost-amount"
              name="amount"
              inputMode="decimal"
              placeholder="49.00"
              className="num"
              aria-invalid={errors.amount ? true : undefined}
              aria-describedby="cost-amount-error"
            />
          </FormField>
        </div>
      </SettingsSection>
    </form>
  );
}
