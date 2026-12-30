import "server-only";
import { SERVICE_IDS, type ServiceId } from "@/config/onboarding";
import { TEMPLATE_TONES, type TemplateChannel, type TemplateId, type TemplateTone } from "@/config/templates";
import { pickPitchIssues } from "@/lib/outreach/pick-issues";
import { recommendTemplate } from "@/lib/templates/recommend";
import { defaultTone } from "@/lib/templates/tone";
import { compactTemplateValues, templateValues, type TemplateInput, type ToneValues } from "@/lib/templates/variables";
import type { LeadDetail } from "@/server/leads/queries";
import { getSenderProfile } from "./sender-profile";
import { websiteHealth } from "@/lib/scores/website-health";
import { listWorkspaceTemplates, type WorkspaceTemplate } from "./templates";

type Workspace = { id: string; serviceType: string | null; senderAddress: string | null };
type LogEntry = { channel: string; status: string };

export type LeadTemplates = {
  templates: WorkspaceTemplate[];
  values: Record<TemplateTone, ToneValues>;
  /** The tone the templates open in for this lead. */
  tone: TemplateTone;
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
/** What the templates are filled from that doesn't depend on the lead, so a page can read it alongside the lead. */
export async function loadTemplateSources(workspaceId: string, userId: string) {
  const [templates, sender] = await Promise.all([listWorkspaceTemplates(workspaceId), getSenderProfile(workspaceId, userId)]);
  return { templates, sender };
}
export type TemplateSources = Awaited<ReturnType<typeof loadTemplateSources>>;

export async function getLeadTemplates(input: {
  workspace: Workspace;
  userId: string;
  lead: LeadDetail;
  reportUrl: string | null;
  /** The lead's mockup link, for the templates that share it. */
  mockupUrl?: string | null;
  log: LogEntry[];
  /** Already loaded with loadTemplateSources; read here when missing. */
  sources?: TemplateSources;
}): Promise<LeadTemplates> {
  const { workspace, lead } = input;
  const { templates, sender } = input.sources ?? (await loadTemplateSources(workspace.id, input.userId));

  const service = SERVICE_IDS.includes(workspace.serviceType as ServiceId) ? (workspace.serviceType as ServiceId) : null;
  const scanned = lead.scan?.status === "completed";
  const issues = scanned && lead.business.website ? pickPitchIssues(lead.scan!.issues, service) : [];
  const hasWebsite = Boolean(lead.business.website);

  const fill: TemplateInput = {
    lead: {
      name: lead.business.name,
      city: lead.business.city,
      category: lead.business.category,
      rating: lead.business.rating,
      reviewCount: lead.business.reviewCount,
      hasWebsite,
      source: lead.business.source,
    },
    searchedNiche: lead.search?.niche ?? null,
    issues,
    health: scanned ? websiteHealth(lead.scan!.categoryScores) : null,
    reportUrl: hasWebsite ? input.reportUrl : null,
    mockupUrl: input.mockupUrl ?? null,
    sender: sender.profile,
    senderAddress: workspace.senderAddress,
  };
  const values = Object.fromEntries(
    TEMPLATE_TONES.map((tone) => [tone, { values: templateValues(fill, tone), shorter: compactTemplateValues(fill, tone) }]),
  ) as Record<TemplateTone, ToneValues>;

  const sent = (channels: string[]) => input.log.filter((e) => channels.includes(e.channel) && UNANSWERED.has(e.status)).length;
  // The log is newest first.
  const replied = (channels: string[]) => input.log.find((e) => channels.includes(e.channel))?.status === "replied";
  const base = { hasWebsite, topIssueCategory: issues[0]?.category ?? null };
  return {
    templates,
    values,
    tone: defaultTone(lead.search?.niche ?? null, lead.business.category),
    recommended: {
      email: recommendTemplate("email", { ...base, sentOnChannel: sent(["email"]), replied: replied(["email"]) }),
      message: recommendTemplate("message", { ...base, sentOnChannel: sent(["whatsapp", "sms"]), replied: replied(["whatsapp", "sms"]) }),
      social: "social_dm",
      form: "form_message",
      call: "call_script",
      visit: "walk_in",
    },
    senderIncomplete: !sender.complete,
  };
}
