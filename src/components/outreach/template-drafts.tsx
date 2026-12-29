"use client";

import { createContext, use, useCallback, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { toast } from "sonner";
import { logTemplateUseAction } from "@/app/(app)/leads/template-actions";
import {
  hasOneVersion,
  MESSAGE_LIMIT,
  SHORT_CHANNELS,
  templateText,
  type OutreachTemplate,
  type TemplateChannel,
  type TemplateId,
  type TemplateTone,
} from "@/config/templates";
import { fillTemplate, fillToFit } from "@/lib/templates/fill";
import { greetingFor, type ToneValues } from "@/lib/templates/variables";
import type { TemplateAction } from "@/lib/templates/usage";
import { celebrate } from "@/components/motion/celebration";

/** A template as the person will send it: filled in, then edited by hand. */
export type Draft = {
  template: OutreachTemplate;
  subject: string;
  body: string;
  /** Required details that were blank, so their paragraphs were left out. */
  missing: string[];
  edited: boolean;
  /** The tone it was written in; a workspace's own version reads the same in both. */
  tone: TemplateTone;
  /** False for a workspace's own version, which has one wording for both tones. */
  hasTones: boolean;
};

type Edit = { subject?: string; body?: string };

type DraftsValue = {
  templates: OutreachTemplate[];
  recommended: Record<TemplateChannel, TemplateId>;
  /** False when templates can't be used yet (locked lead or do not contact). */
  sendable: boolean;
  /** The business's country, which decides whether a plain SMS needs a STOP line. */
  countryCode: string | null;
  tone: TemplateTone;
  setTone: (tone: TemplateTone) => void;
  /** How the sender introduces themselves in this tone, for the profile prompt. */
  intro: string | null;
  selected: Record<TemplateChannel, TemplateId>;
  select: (channel: TemplateChannel, id: TemplateId) => void;
  draft: (id: TemplateId) => Draft;
  edit: (id: TemplateId, edit: Edit) => void;
  discardEdits: (id: TemplateId) => void;
  /** Logs a send in the outreach log; call it as the person copies or opens the draft. */
  logUse: (id: TemplateId, action: TemplateAction) => void;
};

const DraftsContext = createContext<DraftsValue | null>(null);

const followUpDate = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

/** Checks the clock each minute, so a page left open past noon says good afternoon. */
function subscribeToClock(onChange: () => void) {
  const timer = setInterval(onChange, 60_000);
  return () => clearInterval(timer);
}
const localHour = () => new Date().getHours();
/** The server can't know the sender's clock, so it says "Hello" until the page loads. */
const noHour = () => null;

/** Edits are kept per template and tone, so switching tone never loses what was typed. */
const editKey = (id: TemplateId, tone: TemplateTone) => `${id}:${tone}`;
/**
 * Holds the lead's filled templates and the person's edits, so the
 * templates panel and the contact list send the same words.
 */
export function TemplateDraftsProvider({
  leadId,
  templates,
  values,
  tone: initialTone,
  recommended,
  sendable,
  countryCode,
  children,
}: {
  leadId: string;
  templates: OutreachTemplate[];
  values: Record<TemplateTone, ToneValues>;
  /** The tone that fits the lead's niche: Formal for professional services. */
  tone: TemplateTone;
  recommended: Record<TemplateChannel, TemplateId>;
  sendable: boolean;
  countryCode: string | null;
  children: ReactNode;
}) {
  const [selected, setSelected] = useState(recommended);
  const [tone, setTone] = useState(initialTone);
  const [edits, setEdits] = useState<Partial<Record<string, Edit>>>({});
  const byId = useMemo(() => new Map(templates.map((t) => [t.id, t])), [templates]);
  const greeting = greetingFor(useSyncExternalStore(subscribeToClock, localHour, noHour));

  const draft = useCallback(
    (id: TemplateId): Draft => {
      const template = byId.get(id) ?? templates[0]!;
      const text = templateText(template, tone);
      const { values: base, shorter } = values[tone];
      const filled = { ...base, greeting };
      const body = SHORT_CHANNELS.includes(template.channel)
        ? fillToFit(text.body, filled, shorter, MESSAGE_LIMIT)
        : fillTemplate(text.body, filled);
      const subject = text.subject ? fillTemplate(text.subject, filled) : null;
      // A subject that needs a missing detail falls back to something always true.
      const filledSubject = subject && subject.missing.length === 0 ? subject.text : `A quick note for ${filled.business ?? "you"}`;
      const own = edits[editKey(id, tone)];
      return {
        template,
        subject: own?.subject ?? (text.subject ? filledSubject : ""),
        body: own?.body ?? body.text,
        missing: [...new Set([...body.missing, ...(subject?.missing ?? [])])],
        edited: own !== undefined,
        tone,
        hasTones: !hasOneVersion(template),
      };
    },
    [byId, templates, values, edits, tone, greeting],
  );

  const logUse = useCallback(
    (id: TemplateId, action: TemplateAction) => {
      void logTemplateUseAction({ leadId, templateId: id, action }).then((result) => {
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        if (!result.logged) return;
        if (result.firstReportSent) celebrate("first-report", result.workspaceId);
        toast.success("Logged in the outreach log", {
          description: result.followUpOn
            ? `Follow up suggested for ${followUpDate.format(new Date(`${result.followUpOn}T09:00:00Z`))}.`
            : "No follow up after this one.",
        });
      });
    },
    [leadId],
  );

  const value = useMemo<DraftsValue>(
    () => ({
      templates,
      recommended,
      sendable,
      countryCode,
      tone,
      setTone,
      intro: values[tone].values.intro ?? null,
      selected,
      select: (channel, id) => setSelected((s) => ({ ...s, [channel]: id })),
      draft,
      edit: (id, patch) => setEdits((e) => ({ ...e, [editKey(id, tone)]: { ...e[editKey(id, tone)], ...patch } })),
      discardEdits: (id) =>
        setEdits((e) => {
          const next = { ...e };
          delete next[editKey(id, tone)];
          return next;
        }),
      logUse,
    }),
    [templates, recommended, sendable, countryCode, tone, values, selected, draft, logUse],
  );

  return <DraftsContext value={value}>{children}</DraftsContext>;
}

/** The lead's drafts, or null outside a lead page. */
export function useTemplateDrafts(): DraftsValue | null {
  return use(DraftsContext);
}
