"use client";

import { useActionState } from "react";
import { updateSenderProfileAction } from "@/app/(app)/settings/outreach-actions";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { SettingsSection } from "@/components/settings/settings-section";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useActionToast } from "@/hooks/use-action-toast";
import { useFormValues } from "@/hooks/use-form-values";
import { centsToInput } from "@/lib/money";
import type { SenderProfile } from "@/lib/outreach/sender";
import { QUOTE_CURRENCIES, QUOTE_CURRENCY_CODES } from "@/lib/quotes/currency";
import type { SenderPricing } from "@/lib/quotes/quote";

type Field = { id: keyof SenderProfile; label: string; hint: string; placeholder: string; max: number; type?: "url" };

const FIELDS: Field[] = [
  { id: "name", label: "Your name", hint: "Signs every email and message. Friendly messages use your first name.", placeholder: "Erin Tester", max: 80 },
  {
    id: "role",
    label: "Your role",
    hint: "Messages introduce you with it: “I'm Erin, a web designer”. Leave it blank to introduce yourself with your studio instead.",
    placeholder: "web designer",
    max: 60,
  },
  { id: "studioName", label: "Business or studio name", hint: "Shown under your name, and in messages when you leave the role blank.", placeholder: "Northlight Studio", max: 80 },
  { id: "city", label: "Your city", hint: "Messages add it: “a web designer here in Portland”.", placeholder: "Portland", max: 80 },
  {
    id: "service",
    label: "What you do",
    hint: "Finishes the sentence “I …”, in your own words: templates say “I build simple, fast websites for local businesses.”",
    placeholder: "build simple, fast websites for local businesses",
    max: 120,
  },
  { id: "portfolioUrl", label: "Portfolio link", hint: "Shown next to your studio name.", placeholder: "https://northlight.example", max: 500, type: "url" },
  {
    id: "startingPrice",
    label: "Starting price",
    hint: "Used in the call script's answer to “how much does it cost”, quoted as written.",
    placeholder: "from $900",
    max: 60,
  },
];

/**
 * The signed in person's sender profile: how their templates sign and
 * describe what they do. Each teammate has their own, since each sends from
 * their own email. Blank fields are filled from the account and workspace.
 */
export function SenderProfileForm({
  saved,
  defaults,
  pricing,
}: {
  saved: SenderProfile | null;
  defaults: SenderProfile;
  /** Rate, currency and minimum for the quote builder; the currency defaults to the workspace country's. */
  pricing: SenderPricing;
}) {
  const [state, action] = useActionState(updateSenderProfileAction, null);
  useActionToast(state);
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  const form = useFormValues(state);

  return (
    <form key={form.key} noValidate action={action} id="sender-profile">
      <SettingsSection
        title="Sender profile"
        description="Your templates introduce you and sign with these details, never with the workspace name. Only you see yours; each teammate has their own."
        footer={<SubmitButton size="sm">Save profile</SubmitButton>}
      >
        {FIELDS.map((field) => (
          <FormField key={field.id} id={`sender-${field.id}`} label={field.label} hint={field.hint} error={errors[field.id]}>
            <Input
              id={`sender-${field.id}`}
              name={field.id}
              type={field.type ?? "text"}
              defaultValue={form.value(field.id, saved?.[field.id] ?? defaults[field.id] ?? "")}
              placeholder={field.placeholder}
              maxLength={field.max}
              aria-invalid={errors[field.id] ? true : undefined}
              aria-describedby={`sender-${field.id}-hint sender-${field.id}-error`}
              className="max-w-md"
            />
          </FormField>
        ))}
        <FormField
          id="sender-signature"
          label="Signature"
          hint="Optional lines under your name, like a phone number. Keep it short."
          error={errors.signature}
        >
          <Textarea
            id="sender-signature"
            name="signature"
            defaultValue={form.value("signature", saved?.signature ?? "")}
            placeholder={"+1 503 555 0100"}
            maxLength={300}
            rows={3}
            aria-invalid={errors.signature ? true : undefined}
            aria-describedby="sender-signature-hint sender-signature-error"
            className="max-w-md"
          />
        </FormField>

        <div className="flex flex-col gap-4 border-t pt-5">
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-medium">Pricing</h3>
            <p className="text-sm text-muted-foreground">
              The quote builder suggests prices from your rate and the work a lead needs. You always set the final price.
            </p>
          </div>
          <div className="flex flex-wrap items-start gap-4">
            <FormField id="sender-hourlyRate" label="Hourly rate" hint="What you charge for an hour of work." error={errors.hourlyRate}>
              <Input
                id="sender-hourlyRate"
                name="hourlyRate"
                inputMode="decimal"
                defaultValue={form.value("hourlyRate", pricing.hourlyRateCents !== null ? centsToInput(pricing.hourlyRateCents) : "")}
                placeholder="50"
                aria-invalid={errors.hourlyRate ? true : undefined}
                aria-describedby="sender-hourlyRate-hint sender-hourlyRate-error"
                className="num w-36"
              />
            </FormField>
            <FormField
              id="sender-currency"
              label="Currency"
              hint={pricing.currencySaved ? "Quotes and proposals use it." : "From your workspace's country. Quotes and proposals use it."}
              error={errors.currency}
            >
              <Select name="currency" defaultValue={form.value("currency", pricing.currency)}>
                <SelectTrigger id="sender-currency" className="w-56" aria-describedby="sender-currency-hint sender-currency-error">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {QUOTE_CURRENCY_CODES.map((code) => (
                    <SelectItem key={code} value={code}>
                      {code.toUpperCase()} · {QUOTE_CURRENCIES[code].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>
          <FormField
            id="sender-minimumPrice"
            label="Minimum project price"
            hint="Optional. A smaller quote is raised to it."
            error={errors.minimumPrice}
          >
            <Input
              id="sender-minimumPrice"
              name="minimumPrice"
              inputMode="decimal"
              defaultValue={form.value("minimumPrice", pricing.minimumPriceCents !== null ? centsToInput(pricing.minimumPriceCents) : "")}
              placeholder="500"
              aria-invalid={errors.minimumPrice ? true : undefined}
              aria-describedby="sender-minimumPrice-hint sender-minimumPrice-error"
              className="num w-36"
            />
          </FormField>
        </div>
      </SettingsSection>
    </form>
  );
}
