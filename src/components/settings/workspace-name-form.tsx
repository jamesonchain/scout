"use client";

import { useActionState } from "react";
import { renameWorkspaceAction } from "@/app/(app)/settings/general-actions";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { SettingsSection } from "@/components/settings/settings-section";
import { Input } from "@/components/ui/input";
import { useActionToast } from "@/hooks/use-action-toast";
import { useFormValues } from "@/hooks/use-form-values";

export function WorkspaceNameForm({ name, canEdit }: { name: string; canEdit: boolean }) {
  const [state, action] = useActionState(renameWorkspaceAction, null);
  useActionToast(state);
  const error = state && !state.ok ? state.fieldErrors?.name : undefined;
  const form = useFormValues(state);

  return (
    <form key={form.key} action={action}>
      <SettingsSection
        title="Workspace name"
        description="Shown in the sidebar and to teammates you invite."
        footer={
          <SubmitButton size="sm" disabled={!canEdit}>
            Save
          </SubmitButton>
        }
      >
        <FormField
          id="name"
          label="Name"
          error={error}
          hint={canEdit ? undefined : "Only owners and admins can rename the workspace."}
        >
          <Input
            id="name"
            name="name"
            defaultValue={form.value("name", name)}
            maxLength={60}
            disabled={!canEdit}
            aria-invalid={error ? true : undefined}
            aria-describedby="name-hint name-error"
            className="max-w-sm"
          />
        </FormField>
      </SettingsSection>
    </form>
  );
}
