"use client";

import { useActionState, useEffect, useRef } from "react";
import { inviteMemberAction } from "@/app/(app)/settings/team-actions";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { SettingsSection } from "@/components/settings/settings-section";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useActionToast } from "@/hooks/use-action-toast";
import { useFormValues } from "@/hooks/use-form-values";

export function InviteForm({
  seatsUsed,
  seatLimit,
  canInvite,
}: {
  seatsUsed: number;
  seatLimit: number;
  canInvite: boolean;
}) {
  const [state, action] = useActionState(inviteMemberAction, null);
  useActionToast(state);
  const formRef = useRef<HTMLFormElement>(null);
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  const form = useFormValues(state);
  const full = seatsUsed >= seatLimit;
  const disabled = !canInvite || full;

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form key={form.key} noValidate action={action} ref={formRef}>
      <SettingsSection
        title="Invite a teammate"
        description={
          <>
            <span className="num">{seatsUsed}</span> of <span className="num">{seatLimit}</span>{" "}
            {seatLimit === 1 ? "seat" : "seats"} used. Pending invites hold a seat.
            {full ? " The Agency plan includes 3 seats." : null}
          </>
        }
        footer={
          <SubmitButton size="sm" disabled={disabled}>
            Send invite
          </SubmitButton>
        }
      >
        <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
          <FormField id="invite-email" label="Email" error={errors.email}>
            <Input
              id="invite-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="off"
              placeholder="teammate@studio.com"
              defaultValue={form.value("email", "")}
              disabled={disabled}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby="invite-email-error"
            />
          </FormField>
          <FormField id="invite-role" label="Role" error={errors.role}>
            <Select name="role" defaultValue={form.value("role", "member")} disabled={disabled}>
              <SelectTrigger id="invite-role" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="member">Member</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
        </div>
        {!canInvite ? (
          <p className="text-xs text-muted-foreground">Only owners and admins can invite teammates.</p>
        ) : null}
      </SettingsSection>
    </form>
  );
}
