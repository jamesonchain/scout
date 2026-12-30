"use client";

import { CalendarClock, History } from "lucide-react";
import { useActionState, useState } from "react";
import { logOutreachAction } from "@/app/(app)/leads/outreach-actions";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useActionToast } from "@/hooks/use-action-toast";
import { OUTREACH_CHANNELS, OUTREACH_STATUSES, type OutreachStatusId } from "@/lib/validation/outreach-log";

export type OutreachLogItem = {
  id: string;
  channel: keyof typeof OUTREACH_CHANNELS;
  status: OutreachStatusId;
  note: string | null;
  /** Already formatted on the server. */
  when: string;
  followUp: string | null;
  actorName: string | null;
};

/**
 * The user's own record of reaching out to a lead: how, what happened and
 * when to follow up. A follow up date becomes a reminder.
 */
export function OutreachLog({
  leadId,
  entries,
  blockValue,
  defaultChannel = "email",
  today,
}: {
  leadId: string;
  entries: OutreachLogItem[];
  /** The address or domain "Not interested" can add to the do not contact list. */
  blockValue: string | null;
  /** Where "How" starts: the lead's best channel (WhatsApp when confirmed, then email, then a call). */
  defaultChannel?: keyof typeof OUTREACH_CHANNELS;
  /** yyyy-mm-dd in UTC, the earliest follow up date. */
  today: string;
}) {
  const [state, action] = useActionState(logOutreachAction.bind(null, leadId), null);
  useActionToast(state && state.ok ? { ok: true, message: state.message } : state);
  const [status, setStatus] = useState<OutreachStatusId>("sent");
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};

  return (
    <div className="flex flex-col gap-4">
      <form action={action} noValidate className="flex flex-col gap-4 rounded-lg border p-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField id="log-channel" label="How" error={errors.channel}>
            <Select name="channel" defaultValue={defaultChannel}>
              <SelectTrigger id="log-channel" className="w-full" aria-describedby="log-channel-error">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(OUTREACH_CHANNELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField id="log-status" label="What happened" error={errors.status}>
            <Select name="status" value={status} onValueChange={(v) => setStatus(v as OutreachStatusId)}>
              <SelectTrigger id="log-status" className="w-full" aria-describedby="log-status-error">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(OUTREACH_STATUSES).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField id="log-follow-up" label="Follow up on" error={errors.followUpOn}>
            <Input
              id="log-follow-up"
              name="followUpOn"
              type="date"
              min={today}
              aria-invalid={errors.followUpOn ? true : undefined}
              aria-describedby="log-follow-up-error"
            />
          </FormField>
        </div>
        <FormField id="log-note" label="Note (optional)" error={errors.note}>
          <Textarea id="log-note" name="note" rows={2} maxLength={500} placeholder="Sent the friendly email to the owner" />
        </FormField>
        {status === "not_interested" && blockValue ? (
          <div className="flex items-center gap-2">
            <Checkbox id="log-dnc" name="doNotContact" value={blockValue} defaultChecked />
            <Label htmlFor="log-dnc" className="font-normal">
              Add {blockValue} to the do not contact list
            </Label>
          </div>
        ) : null}
        <div className="flex justify-end">
          <SubmitButton size="sm">Log it</SubmitButton>
        </div>
      </form>

      {entries.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <History className="size-4" aria-hidden="true" />
          Nothing logged yet. Log each email, message or call to keep track and get follow up reminders.
        </p>
      ) : (
        <ol className="flex flex-col gap-3" aria-label="Outreach so far">
          {entries.map((entry) => (
            <li key={entry.id} className="flex flex-col gap-0.5 border-l-2 pl-3 text-sm">
              <span>
                <span className="font-medium">{OUTREACH_CHANNELS[entry.channel]}</span>
                <span className="text-muted-foreground"> · {OUTREACH_STATUSES[entry.status]}</span>
              </span>
              {entry.note ? <span className="text-muted-foreground">{entry.note}</span> : null}
              <span className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                <span>
                  {entry.when}
                  {entry.actorName ? ` by ${entry.actorName}` : ""}
                </span>
                {entry.followUp ? (
                  <span className="inline-flex items-center gap-1">
                    <CalendarClock className="size-3" aria-hidden="true" />
                    Follow up {entry.followUp}
                  </span>
                ) : null}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
