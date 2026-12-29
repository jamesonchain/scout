"use client";

import { useActionState } from "react";
import { updateOutreachSettingsAction } from "@/app/(app)/settings/outreach-actions";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { SettingsSection } from "@/components/settings/settings-section";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useActionToast } from "@/hooks/use-action-toast";
import { useFormValues } from "@/hooks/use-form-values";

/** What you charge, for the pitch, and the business address every email ends with. */
export function OutreachSettingsForm({
  values,
  canEdit,
}: {
  values: { priceRange: string | null; senderAddress: string | null };
  canEdit: boolean;
}) {
  const [state, action] = useActionState(updateOutreachSettingsAction, null);
  useActionToast(state);
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  const form = useFormValues(state);

  return (
    <form key={form.key} noValidate action={action}>
      <SettingsSection
        title="Pitch details"
        description="Scout's email drafts mention your price range and end with your business details, as cold email rules ask."
        footer={
          <SubmitButton size="sm" disabled={!canEdit}>
            Save
          </SubmitButton>
        }
      >
        <FormField
          id="priceRange"
          label="Price range"
          hint="Quoted as written, like “$800 to $2,000” or “from £450”. Leave blank to leave prices out."
          error={errors.priceRange}
        >
          <Input
            id="priceRange"
            name="priceRange"
            defaultValue={form.value("priceRange", values.priceRange ?? "")}
            placeholder="$800 to $2,000"
            maxLength={60}
            disabled={!canEdit}
            aria-invalid={errors.priceRange ? true : undefined}
            aria-describedby="priceRange-hint priceRange-error"
            className="max-w-md"
          />
        </FormField>
        <FormField
          id="senderAddress"
          label="Business postal address"
          hint="Added under every draft with your name. US law (CAN-SPAM) asks for a valid postal address in commercial email."
          error={errors.senderAddress}
        >
          <Textarea
            id="senderAddress"
            name="senderAddress"
            defaultValue={form.value("senderAddress", values.senderAddress ?? "")}
            placeholder={"Pixel Studio\n12 Mill Lane, Leeds LS1 4AB"}
            maxLength={200}
            rows={3}
            disabled={!canEdit}
            aria-invalid={errors.senderAddress ? true : undefined}
            aria-describedby="senderAddress-hint senderAddress-error"
            className="max-w-md"
          />
        </FormField>
      </SettingsSection>
    </form>
  );
}
