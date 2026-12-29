"use client";

import { AtSign, Globe, Phone, Trash2 } from "lucide-react";
import { useActionState, useTransition } from "react";
import { toast } from "sonner";
import { addDoNotContactAction, removeDoNotContactAction } from "@/app/(app)/settings/outreach-actions";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { SettingsSection } from "@/components/settings/settings-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useActionToast } from "@/hooks/use-action-toast";
import { useFormValues } from "@/hooks/use-form-values";
import { formatRelativeTime } from "@/lib/format";

type Entry = { id: string; kind: "email" | "domain" | "phone"; value: string; reason: string | null; createdAt: Date };

const icons = { email: AtSign, domain: Globe, phone: Phone };

/** Who the workspace must not contact again, with a form to add more. */
export function DoNotContactList({ entries, canRemove }: { entries: Entry[]; canRemove: boolean }) {
  const [state, action] = useActionState(addDoNotContactAction, null);
  useActionToast(state);
  const [pending, startTransition] = useTransition();
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  const form = useFormValues(state);

  return (
    <SettingsSection
      title="Do not contact"
      description="When someone asks you to stop, add them here. Scout warns before you draft or send to anyone on this list."
    >
      <form key={form.key} noValidate action={action} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <FormField id="dnc-value" label="Email, domain or phone" error={errors.value}>
            <Input
              id="dnc-value"
              name="value"
              placeholder="owner@acme.com, acme.com or +1 512 555 0100"
              maxLength={200}
              defaultValue={form.value("value", "")}
              aria-invalid={errors.value ? true : undefined}
              aria-describedby="dnc-value-error"
            />
          </FormField>
        </div>
        <div className="flex-1">
          <FormField id="dnc-reason" label="Reason (optional)">
            <Input id="dnc-reason" name="reason" defaultValue={form.value("reason", "")} placeholder="Asked not to be contacted" maxLength={200} />
          </FormField>
        </div>
        <SubmitButton size="default" variant="outline">
          Add
        </SubmitButton>
      </form>

      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nobody is on the list yet.</p>
      ) : (
        <ul className="divide-y rounded-md border">
          {entries.map((entry) => {
            const Icon = icons[entry.kind];
            return (
              <li key={entry.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className={entry.kind === "phone" ? "num truncate" : "truncate"}>{entry.value}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {[entry.reason, `Added ${formatRelativeTime(entry.createdAt)}`].filter(Boolean).join(" · ")}
                  </span>
                </div>
                {canRemove ? (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    disabled={pending}
                    aria-label={`Remove ${entry.value} from the list`}
                    onClick={() =>
                      startTransition(async () => {
                        const result = await removeDoNotContactAction(entry.id);
                        if (result.ok) toast.success(result.message ?? "Removed.");
                        else if (result.error) toast.error(result.error);
                      })
                    }
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </SettingsSection>
  );
}
