"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { updateWhiteLabelAction } from "@/app/(app)/settings/branding-actions";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { SettingsSection } from "@/components/settings/settings-section";
import { Input } from "@/components/ui/input";
import { routes } from "@/config/routes";
import { useActionToast } from "@/hooks/use-action-toast";
import { useFormValues } from "@/hooks/use-form-values";
import { normalizeHex } from "@/lib/color";

/**
 * Agency logo and color, and the switch that removes Scout from reports and
 * proposals. The switch needs Pro or Agency; logo and color save on any plan.
 */
export function WhiteLabelForm({
  values,
  canEdit,
  planAllows,
}: {
  values: { logoUrl: string | null; brandColor: string | null; whiteLabel: boolean };
  canEdit: boolean;
  planAllows: boolean;
}) {
  const [state, action] = useActionState(updateWhiteLabelAction, null);
  useActionToast(state);
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  const [color, setColor] = useState(values.brandColor ?? "");
  const swatch = normalizeHex(color);
  // The color is controlled, so it keeps what was typed; the rest refill from what was sent.
  const form = useFormValues(state);

  return (
    <form key={form.key} noValidate action={action}>
      <SettingsSection
        title="White label"
        description="Show your agency instead of Scout on audit reports and proposals."
        footer={
          <SubmitButton size="sm" disabled={!canEdit}>
            Save
          </SubmitButton>
        }
      >
        <FormField
          id="logoUrl"
          label="Agency logo link"
          hint="A wide logo on a transparent background, as an https:// link."
          error={errors.logoUrl}
        >
          <Input
            id="logoUrl"
            name="logoUrl"
            type="url"
            inputMode="url"
            defaultValue={form.value("logoUrl", values.logoUrl ?? "")}
            placeholder="https://"
            disabled={!canEdit}
            aria-invalid={errors.logoUrl ? true : undefined}
            aria-describedby="logoUrl-hint logoUrl-error"
            className="max-w-md"
          />
        </FormField>
        <FormField
          id="brandColor"
          label="Agency color"
          hint="Used for the call to action on white label reports."
          error={errors.brandColor}
        >
          <div className="flex max-w-xs items-center gap-2">
            <span
              aria-hidden="true"
              className="size-9 shrink-0 rounded-md border"
              style={{ backgroundColor: swatch ?? "transparent" }}
            />
            <Input
              id="brandColor"
              name="brandColor"
              value={color}
              onChange={(event) => setColor(event.target.value)}
              placeholder="#1d4ed8"
              maxLength={7}
              spellCheck={false}
              disabled={!canEdit}
              className="num"
              aria-invalid={errors.brandColor ? true : undefined}
              aria-describedby="brandColor-hint brandColor-error"
            />
          </div>
        </FormField>
        <div className="flex flex-col gap-2">
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              name="whiteLabel"
              defaultChecked={form.checked("whiteLabel", values.whiteLabel) && planAllows}
              disabled={!canEdit || !planAllows}
              className="mt-0.5 size-4 accent-[var(--brand)] disabled:opacity-50"
              aria-describedby="whiteLabel-hint"
            />
            <span className="flex flex-col gap-0.5">
              <span className="font-medium">Remove Scout branding</span>
              <span id="whiteLabel-hint" className="text-muted-foreground">
                {planAllows ? (
                  "Reports and proposals show only your agency's name and logo."
                ) : (
                  <>
                    Part of Pro and Agency.{" "}
                    <Link href={routes.settingsBilling} className="font-medium text-foreground underline underline-offset-4">
                      See plans
                    </Link>
                  </>
                )}
              </span>
            </span>
          </label>
        </div>
      </SettingsSection>
    </form>
  );
}
