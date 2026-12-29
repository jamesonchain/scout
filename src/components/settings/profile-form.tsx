"use client";

import { useActionState } from "react";
import { updateProfileAction } from "@/app/(app)/settings/profile-actions";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { SettingsSection } from "@/components/settings/settings-section";
import { Input } from "@/components/ui/input";
import { useActionToast } from "@/hooks/use-action-toast";
import { useFormValues } from "@/hooks/use-form-values";

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const [state, action] = useActionState(updateProfileAction, null);
  useActionToast(state);
  const error = state && !state.ok ? state.fieldErrors?.name : undefined;
  const form = useFormValues(state);

  return (
    <form key={form.key} action={action}>
      <SettingsSection
        title="Profile"
        description="Your name appears on reports and proposals you send."
        footer={<SubmitButton size="sm">Save</SubmitButton>}
      >
        <FormField id="profile-name" label="Full name" error={error}>
          <Input
            id="profile-name"
            name="name"
            defaultValue={form.value("name", name)}
            autoComplete="name"
            maxLength={80}
            aria-invalid={error ? true : undefined}
            aria-describedby="profile-name-error"
            className="max-w-sm"
          />
        </FormField>
        <FormField id="profile-email" label="Email" hint="Sign in links are sent to this email.">
          <Input id="profile-email" value={email} readOnly disabled className="max-w-sm" aria-describedby="profile-email-hint" />
        </FormField>
      </SettingsSection>
    </form>
  );
}
