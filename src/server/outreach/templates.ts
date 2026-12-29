import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { outreachTemplates } from "@/db/schema";
import { DEFAULT_TEMPLATES, TEMPLATE_IDS, type OutreachTemplate, type TemplateId } from "@/config/templates";
import type { TemplateEdit } from "@/lib/validation/templates";
import { writeAudit } from "@/server/audit/log";

/** A template as a workspace uses it: its own version when saved, else Scout's default. */
export type WorkspaceTemplate = OutreachTemplate & {
  customized: boolean;
  defaultSubject: string | null;
  defaultBody: string;
};

const isTemplateId = (key: string): key is TemplateId => (TEMPLATE_IDS as readonly string[]).includes(key);

/** Every template in Scout's order, with this workspace's saved versions applied. */
export async function listWorkspaceTemplates(workspaceId: string): Promise<WorkspaceTemplate[]> {
  const rows = await db
    .select({ key: outreachTemplates.templateKey, subject: outreachTemplates.subject, body: outreachTemplates.body })
    .from(outreachTemplates)
    .where(eq(outreachTemplates.workspaceId, workspaceId));
  const saved = new Map(rows.filter((row) => isTemplateId(row.key)).map((row) => [row.key, row]));

  return DEFAULT_TEMPLATES.map((template) => {
    const own = saved.get(template.id);
    return {
      ...template,
      subject: own ? own.subject : template.subject,
      body: own ? own.body : template.body,
      // A workspace's own words are used in both tones.
      formal: own ? { subject: own.subject, body: own.body } : template.formal,
      customized: Boolean(own),
      defaultSubject: template.subject,
      defaultBody: template.body,
    };
  });
}

/** Saves the workspace's own version of a template. */
export async function saveWorkspaceTemplate(input: { workspaceId: string; userId: string; edit: TemplateEdit }): Promise<void> {
  const { templateId, subject, body } = input.edit;
  await db
    .insert(outreachTemplates)
    .values({ workspaceId: input.workspaceId, templateKey: templateId, subject, body, updatedById: input.userId })
    .onConflictDoUpdate({
      target: [outreachTemplates.workspaceId, outreachTemplates.templateKey],
      set: { subject, body, updatedById: input.userId, updatedAt: new Date() },
    });
  await writeAudit({
    workspaceId: input.workspaceId,
    actorId: input.userId,
    action: "settings.template_updated",
    targetType: "template",
    targetId: templateId,
  });
}

/** Goes back to Scout's default for a template. */
export async function resetWorkspaceTemplate(input: { workspaceId: string; userId: string; templateId: TemplateId }): Promise<void> {
  await db
    .delete(outreachTemplates)
    .where(and(eq(outreachTemplates.workspaceId, input.workspaceId), eq(outreachTemplates.templateKey, input.templateId)));
  await writeAudit({
    workspaceId: input.workspaceId,
    actorId: input.userId,
    action: "settings.template_reset",
    targetType: "template",
    targetId: input.templateId,
  });
}
