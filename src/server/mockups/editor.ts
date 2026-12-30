import "server-only";
import { env } from "@/env";
import { TEMPLATE_BY_ID, templateText, type TemplateId } from "@/config/templates";
import { collectContacts } from "@/lib/leads/contacts";
import { leadPhones, markWhatsApp } from "@/lib/leads/whatsapp";
import { logChannelFor } from "@/lib/outreach/channels";
import { fillTemplate } from "@/lib/templates/fill";
import { templateValues } from "@/lib/templates/variables";
import { getLeadDetail } from "@/server/leads/queries";
import { listOutreachLog } from "@/server/outreach/log";
import { loadTemplateSources } from "@/server/outreach/lead-templates";
import { getLeadDeal } from "@/server/pipeline/queries";
import { defaultTone } from "@/lib/templates/tone";
import { draftMockup, getLeadMockup, mockupSender } from "./mockups";

/** Stands in for the link until the mockup is saved; the editor swaps in the real one. */
export const MOCKUP_LINK_MARK = "{{mockup_link}}";

type Workspace = { id: string; name: string; ctaName: string | null; senderAddress: string | null };

/** Everything the mockup editor shows for a lead: the mockup (or a first draft), how to send it, and the deal's stage. */
export async function getMockupEditor(workspace: Workspace, user: { id: string; name: string | null }, leadId: string) {
  const [lead, saved, deal, log, sources] = await Promise.all([
    getLeadDetail(workspace.id, leadId),
    getLeadMockup(workspace.id, leadId),
    getLeadDeal(workspace.id, leadId),
    listOutreachLog(workspace.id, leadId),
    loadTemplateSources(workspace.id, user.id),
  ]);
  if (!lead) return null;
  const draft = saved ?? (await draftMockup(workspace.id, leadId, await mockupSender(workspace, user), lead.search?.niche ?? null));
  if (!draft) return null;

  const b = lead.business;
  const contacts = markWhatsApp(collectContacts({ business: b, saved: lead.contacts }), b.countryCode);
  const phones = leadPhones(contacts, b.countryCode);
  const emails = contacts.filter((c) => c.type === "email").map((c) => c.value);
  const facts = {
    emails: emails.length,
    phones,
    socials: contacts.flatMap((c) => (c.type === "social" && (c.label === "instagram" || c.label === "facebook") ? [{ network: c.label as "instagram" | "facebook" }] : [])),
    forms: contacts.filter((c) => c.type === "form").length,
    hasAddress: Boolean(b.address),
  };

  // The share messages, from the workspace's own versions of the mockup templates.
  const tone = defaultTone(lead.search?.niche ?? null, b.category);
  const values = templateValues(
    {
      lead: { name: b.name, city: b.city, category: b.category, rating: b.rating, reviewCount: b.reviewCount, hasWebsite: Boolean(b.website), source: b.source },
      searchedNiche: lead.search?.niche ?? null,
      issues: [],
      reportUrl: null,
      mockupUrl: MOCKUP_LINK_MARK,
      sender: sources.sender.profile,
      senderAddress: workspace.senderAddress,
    },
    tone,
  );
  const fill = (id: TemplateId) => {
    const template = sources.templates.find((t) => t.id === id) ?? TEMPLATE_BY_ID[id];
    const text = templateText(template, tone);
    return { subject: text.subject ? fillTemplate(text.subject, values).text : null, body: fillTemplate(text.body, values).text };
  };

  return {
    lead: { id: lead.lead.id, name: b.name, hasWebsite: Boolean(b.website) },
    /** The app's address, for the share link. */
    origin: env.NEXT_PUBLIC_APP_URL.replace(/\/$/, ""),
    mockup: { kind: draft.kind, content: draft.content, facts: draft.facts, slug: saved?.slug ?? null, sharedAt: saved?.sharedAt ?? null },
    channel: logChannelFor(facts),
    email: emails[0] ?? null,
    whatsapp: phones.find((p) => p.whatsapp === "confirmed" && p.international)?.international ?? null,
    messages: { email: fill("mockup"), message: fill("message_mockup") },
    // Proposal or later: no need to suggest moving there.
    atProposal: deal ? deal.stage.kind !== "open" || deal.stage.key === "proposal" : false,
    replied: log.some((e) => e.status === "replied" || e.status === "meeting_booked"),
  };
}
export type MockupEditorData = NonNullable<Awaited<ReturnType<typeof getMockupEditor>>>;
