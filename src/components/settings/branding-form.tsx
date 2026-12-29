"use client";

import { useActionState } from "react";
import { updateBrandingAction } from "@/app/(app)/settings/branding-actions";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { SettingsSection } from "@/components/settings/settings-section";
import { Input } from "@/components/ui/input";
import { useActionToast } from "@/hooks/use-action-toast";
import { useFormValues } from "@/hooks/use-form-values";

export function BrandingForm({
  values,
  canEdit,
}: {
  values: { ctaName: string | null; ctaPhotoUrl: string | null; bookingUrl: string | null };
  canEdit: boolean;
}) {
  const [state, action] = useActionState(updateBrandingAction, null);
  useActionToast(state);
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  const form = useFormValues(state);

  return (
    <form key={form.key} noValidate action={action}>
      <SettingsSection
        title="Report call to action"
        description="Every audit report ends with this card, so prospects know who to contact and how to book a call."
        footer={
          <SubmitButton size="sm" disabled={!canEdit}>
            Save
          </SubmitButton>
        }
      >
        <FormField
          id="ctaName"
          label="Name shown to prospects"
          hint="Your name or your studio's name."
          error={errors.ctaName}
        >
          <Input
            id="ctaName"
            name="ctaName"
            defaultValue={form.value("ctaName", values.ctaName ?? "")}
            placeholder="Jane Doe, Pixel Studio"
            maxLength={80}
            disabled={!canEdit}
            aria-invalid={errors.ctaName ? true : undefined}
            aria-describedby="ctaName-hint ctaName-error"
            className="max-w-md"
          />
        </FormField>
        <FormField
          id="ctaPhotoUrl"
          label="Photo link"
          hint="A square headshot or logo, as an https:// link."
          error={errors.ctaPhotoUrl}
        >
          <Input
            id="ctaPhotoUrl"
            name="ctaPhotoUrl"
            type="url"
            inputMode="url"
            defaultValue={form.value("ctaPhotoUrl", values.ctaPhotoUrl ?? "")}
            placeholder="https://"
            disabled={!canEdit}
            aria-invalid={errors.ctaPhotoUrl ? true : undefined}
            aria-describedby="ctaPhotoUrl-hint ctaPhotoUrl-error"
            className="max-w-md"
          />
        </FormField>
        <FormField
          id="bookingUrl"
          label="Booking link"
          hint="Where prospects book a call, e.g. your Cal.com or Calendly page."
          error={errors.bookingUrl}
        >
          <Input
            id="bookingUrl"
            name="bookingUrl"
            type="url"
            inputMode="url"
            defaultValue={form.value("bookingUrl", values.bookingUrl ?? "")}
            placeholder="https://cal.com/you"
            disabled={!canEdit}
            aria-invalid={errors.bookingUrl ? true : undefined}
            aria-describedby="bookingUrl-hint bookingUrl-error"
            className="max-w-md"
          />
        </FormField>
      </SettingsSection>
    </form>
  );
}
