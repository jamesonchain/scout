import "server-only";
import { SERVICE_IDS, type ServiceId } from "@/config/onboarding";
import type { TemplateChannel, TemplateId } from "@/config/templates";
import { pickPitchIssues } from "@/lib/outreach/pick-issues";
import type { TemplateValues } from "@/lib/templates/fill";
import { recommendTemplate } from "@/lib/templates/recommend";
import { templateValues } from "@/lib/templates/variables";
import type { LeadDetail } from "@/server/leads/queries";
import { getSenderProfile } from "./sender-profile";
import { websiteHealth } from "@/lib/scores/website-health";
import { listWorkspaceTemplates, type WorkspaceTemplate } from "./templates";

type Workspace = { id: string; serviceType: string | null; senderAddress: string | null };
type LogEntry = { channel: string; status: string };

export type LeadTemplates = {
  templates: WorkspaceTemplate[];
  values: TemplateValues;
  recommended: Record<TemplateChannel, TemplateId>;
  senderIncomplete: boolean;
};

/** Sends that went out and got no answer, which move the recommendation to the next follow up. */
const UNANSWERED = new Set(["sent", "no_reply"]);

/**
 * Everything the lead page needs to fill templates: the workspace's
 * templates, the values from the lead's real details and the sender's
 * profile, and the template that fits each channel best right now.
 */
export async function getLeadTemplates(input: {
  workspace: Workspace;
  userId: string;
  lead: LeadDetail;
  reportUrl: string | null;
  log: LogEntry[];
}): Promise<LeadTemplates> {
  const { workspace, lead } = input;
  const [templates, sender] = await Promise.all([listWorkspaceTemplates(workspace.id), getSenderProfile(workspace.id, input.userId)]);

  const service = SERVICE_IDS.includes(workspace.serviceType as ServiceId) ? (workspace.serviceType as ServiceId) : null;
  const scanned = lead.scan?.status === "completed";
  const issues = scanned && lead.business.website ? pickPitchIssues(lead.scan!.issues, service) : [];
  const hasWebsite = Boolean(lead.business.website);

  const values = templateValues({
    lead: {
      name: lead.business.name,
      city: lead.business.city,
      category: lead.business.category,
      rating: lead.business.rating,
      reviewCount: lead.business.reviewCount,
      hasWebsite,
    },
    searchedNiche: lead.search?.niche ?? null,
    issues,
    health: scanned ? websiteHealth(lead.scan!.categoryScores) : null,
    reportUrl: hasWebsite ? input.reportUrl : null,
    sender: sender.profile,
    senderAddress: workspace.senderAddress,
  });

  const sent = (channels: string[]) => input.log.filter((e) => channels.includes(e.channel) && UNANSWERED.has(e.status)).length;
  const base = { hasWebsite, topIssueCategory: issues[0]?.category ?? null };
  return {
    templates,
    values,
    recommended: {
      email: recommendTemplate("email", { ...base, sentOnChannel: sent(["email"]) }),
      message: recommendTemplate("message", { ...base, sentOnChannel: sent(["whatsapp", "sms"]) }),
      social: "social_dm",
      form: "form_message",
      call: "call_script",
      visit: "walk_in",
    },
    senderIncomplete: !sender.complete,
  };
}
