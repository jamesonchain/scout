"use client";

import { createContext, use, useCallback, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { logTemplateUseAction } from "@/app/(app)/leads/template-actions";
import type { OutreachTemplate, TemplateChannel, TemplateId } from "@/config/templates";
import { fillTemplate, type TemplateValues } from "@/lib/templates/fill";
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
};

type Edit = { subject?: string; body?: string };

type DraftsValue = {
  templates: OutreachTemplate[];
  recommended: Record<TemplateChannel, TemplateId>;
  /** False when templates can't be used yet (locked lead or do not contact). */
  sendable: boolean;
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

/**
 * Holds the lead's filled templates and the person's edits, so the
 * templates panel and the contact list send the same words.
 */
export function TemplateDraftsProvider({
  leadId,
  templates,
  values,
  recommended,
  sendable,
  children,
}: {
  leadId: string;
  templates: OutreachTemplate[];
  values: TemplateValues;
  recommended: Record<TemplateChannel, TemplateId>;
  sendable: boolean;
  children: ReactNode;
}) {
  const [selected, setSelected] = useState(recommended);
  const [edits, setEdits] = useState<Partial<Record<TemplateId, Edit>>>({});
  const byId = useMemo(() => new Map(templates.map((t) => [t.id, t])), [templates]);

  const draft = useCallback(
    (id: TemplateId): Draft => {
      const template = byId.get(id) ?? templates[0]!;
      const body = fillTemplate(template.body, values);
      const subject = template.subject ? fillTemplate(template.subject, values) : null;
      // A subject that needs a missing detail falls back to something always true.
      const filledSubject = subject && subject.missing.length === 0 ? subject.text : `A quick note for ${values.business ?? "you"}`;
      const own = edits[id];
      return {
        template,
        subject: own?.subject ?? (template.subject ? filledSubject : ""),
        body: own?.body ?? body.text,
        missing: [...new Set([...body.missing, ...(subject?.missing ?? [])])],
        edited: own !== undefined,
      };
    },
    [byId, templates, values, edits],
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
      selected,
      select: (channel, id) => setSelected((s) => ({ ...s, [channel]: id })),
      draft,
      edit: (id, patch) => setEdits((e) => ({ ...e, [id]: { ...e[id], ...patch } })),
      discardEdits: (id) =>
        setEdits((e) => {
          const next = { ...e };
          delete next[id];
          return next;
        }),
      logUse,
    }),
    [templates, recommended, sendable, selected, draft, logUse],
  );

  return <DraftsContext value={value}>{children}</DraftsContext>;
}

/** The lead's drafts, or null outside a lead page. */
export function useTemplateDrafts(): DraftsValue | null {
  return use(DraftsContext);
}
