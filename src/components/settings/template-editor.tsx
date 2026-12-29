"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { resetTemplateAction, saveTemplateAction } from "@/app/(app)/settings/template-actions";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { SendYourselfNote } from "@/components/outreach/send-yourself-note";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TEMPLATE_CHANNELS, TEMPLATE_VARIABLES, type TemplateChannel, type TemplateId } from "@/config/templates";
import { useActionToast } from "@/hooks/use-action-toast";
import { useFormValues } from "@/hooks/use-form-values";
import { TEMPLATE_LIMITS } from "@/lib/validation/templates";
import { cn } from "@/lib/utils";
import type { WorkspaceTemplate } from "@/server/outreach/templates";

const CHANNELS = Object.keys(TEMPLATE_CHANNELS) as TemplateChannel[];

/**
 * The workspace's template library: pick a template, edit its subject and
 * text with the tokens Scout fills in, save it for the whole workspace or
 * go back to Scout's default.
 */
export function TemplateEditor({ templates }: { templates: WorkspaceTemplate[] }) {
  const [selectedId, setSelectedId] = useState<TemplateId>(templates[0]!.id);
  const selected = templates.find((t) => t.id === selectedId) ?? templates[0]!;

  return (
    <div className="grid gap-6 lg:grid-cols-[15rem_1fr]">
      <nav aria-label="Templates" className="flex flex-col gap-5">
        {CHANNELS.map((channel) => (
          <div key={channel} className="flex flex-col gap-1">
            <h3 className="px-2 text-xs font-medium text-muted-foreground">{TEMPLATE_CHANNELS[channel]}</h3>
            <ul className="flex flex-col">
              {templates
                .filter((t) => t.channel === channel)
                .map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(t.id)}
                      aria-current={t.id === selected.id ? "true" : undefined}
                      className={cn(
                        "flex min-h-9 w-full items-center justify-between gap-2 rounded-md px-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                        t.id === selected.id ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                      )}
                    >
                      <span className="truncate">{t.name}</span>
                      {t.customized ? <span className="size-1.5 shrink-0 rounded-full bg-brand" aria-label="Edited" /> : null}
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </nav>
      <TemplateForm key={selected.id} template={selected} />
    </div>
  );
}

function TemplateForm({ template }: { template: WorkspaceTemplate }) {
  const [state, action] = useActionState(saveTemplateAction, null);
  useActionToast(state);
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  const form = useFormValues(state);
  const [resetting, startReset] = useTransition();
  const subjectRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const lastFocused = useRef<"subject" | "body">("body");
  const isEmail = template.channel === "email";

  // Show what the server holds after a save or a reset; the fields are uncontrolled.
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.value = template.body;
    if (subjectRef.current) subjectRef.current.value = template.subject ?? "";
  }, [template.body, template.subject]);
  const fieldId = (name: string) => `template-${template.id}-${name}`;

  /** Puts a token where the cursor was in the last field edited. */
  function insertToken(token: string) {
    const field = lastFocused.current === "subject" && subjectRef.current ? subjectRef.current : bodyRef.current;
    if (!field) return;
    const text = `{${token}}`;
    const start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? start;
    field.setRangeText(text, start, end, "end");
    field.focus();
  }

  function reset() {
    startReset(async () => {
      const result = await resetTemplateAction(template.id);
      if (result.ok) toast.success(result.message ?? "Template reset.");
      else toast.error(result.error ?? "Couldn't reset the template.");
    });
  }

  return (
    <form key={form.key} noValidate action={action} className="flex min-w-0 flex-col overflow-hidden rounded-lg border bg-card" aria-labelledby={fieldId("title")}>
      <input type="hidden" name="templateId" value={template.id} />
      <div className="flex flex-col gap-6 p-6">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id={fieldId("title")} className="text-base font-medium">
              {template.name}
            </h2>
            <Badge variant={template.customized ? "default" : "secondary"}>{template.customized ? "Edited" : "Scout default"}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">{template.description}</p>
          <p className="text-sm text-muted-foreground">
            {template.customized
              ? "Your version is used in both tones, so the Formal and Friendly switch on lead pages is hidden for it."
              : "Scout's default comes in a Formal and a Friendly tone; this is the Friendly one. Saving your own version replaces both."}
          </p>
        </div>

        {isEmail ? (
          <FormField id={fieldId("subject")} label="Subject" error={errors.subject}>
            <Input
              ref={subjectRef}
              id={fieldId("subject")}
              name="subject"
              defaultValue={form.value("subject", template.subject ?? "")}
              maxLength={TEMPLATE_LIMITS.subject}
              onFocus={() => (lastFocused.current = "subject")}
              aria-invalid={errors.subject ? true : undefined}
              aria-describedby={`${fieldId("subject")}-error`}
            />
          </FormField>
        ) : null}

        <FormField
          id={fieldId("body")}
          label={template.channel === "call" || template.channel === "visit" ? "Script" : "Message"}
          hint="Blank details are left out: a paragraph that needs a missing detail, like a scan issue, is skipped."
          error={errors.body}
        >
          <Textarea
            ref={bodyRef}
            id={fieldId("body")}
            name="body"
            defaultValue={form.value("body", template.body)}
            maxLength={TEMPLATE_LIMITS.body}
            rows={template.channel === "message" || template.channel === "social" ? 6 : 16}
            onFocus={() => (lastFocused.current = "body")}
            aria-invalid={errors.body ? true : undefined}
            aria-describedby={`${fieldId("body")}-hint ${fieldId("body")}-error`}
            className="font-mono text-[13px] leading-6"
          />
        </FormField>

        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Insert a detail</h3>
          <p className="text-xs text-muted-foreground">Scout fills these with the lead&apos;s details and your sender profile.</p>
          <ul className="flex flex-wrap gap-1.5">
            {TEMPLATE_VARIABLES.map((variable) => (
              <li key={variable.token}>
                <button
                  type="button"
                  onClick={() => insertToken(variable.token)}
                  title={variable.label}
                  className="min-h-8 rounded-md border bg-background px-2 font-mono text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {`{${variable.token}}`}
                  <span className="sr-only">: {variable.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t bg-muted/40 px-6 py-3">
        <SendYourselfNote className="mr-auto" />
        {template.customized ? (
          <Button type="button" variant="ghost" size="sm" onClick={reset} disabled={resetting}>
            {resetting ? "Resetting…" : "Reset to default"}
          </Button>
        ) : null}
        <SubmitButton size="sm">Save template</SubmitButton>
      </div>
    </form>
  );
}
