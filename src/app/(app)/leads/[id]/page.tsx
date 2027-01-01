import { AlertTriangle, Calculator, ExternalLink, Globe, Star, Store } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { PageTrail } from "@/components/navigation/page-trail";
import { ActivityTimeline } from "@/components/leads/activity-timeline";
import { AutoContactCheck } from "@/components/leads/auto-contact-check";
import { AutoScan } from "@/components/leads/auto-scan";
import { scanTarget } from "@/lib/domain";
import { BrandKitPanel } from "@/components/leads/brand-kit-panel";
import { ContactFoundBadge } from "@/components/leads/contact-found-badge";
import { ContactsPanel } from "@/components/leads/contacts-panel";
import { HowToReach } from "@/components/leads/how-to-reach";
import { NoWebsiteBadge } from "@/components/leads/no-website-badge";
import { NoWebsiteSummary } from "@/components/leads/no-website-summary";
import { OpportunityBreakdown } from "@/components/leads/opportunity-breakdown";
import { IssuesList } from "@/components/leads/issues-list";
import { LeadNotes } from "@/components/leads/lead-notes";
import { OutreachLog } from "@/components/outreach/outreach-log";
import { MessagesPanel } from "@/components/outreach/messages-panel";
import { OutreachPanel } from "@/components/outreach/outreach-panel";
import { AutoBrandKit } from "@/components/leads/auto-brand-kit";
import { AutoReport } from "@/components/outreach/auto-report";
import { TemplateDraftsProvider } from "@/components/outreach/template-drafts";
import { type LeadPhone, TemplatesPanel } from "@/components/outreach/templates-panel";
import { LeadPipelinePanel } from "@/components/pipeline/lead-pipeline-panel";
import { LeadActionBar } from "@/components/leads/lead-action-bar";
import { LeadMobileTabs } from "@/components/leads/lead-mobile-tabs";
import { ReportPanel } from "@/components/reports/report-panel";
import { SiteScreenshots } from "@/components/leads/site-screenshots";
import { ScanLeadButton } from "@/components/scans/scan-lead-button";
import { ScanWatcher } from "@/components/scans/scan-watcher";
import { CategoryBars } from "@/components/scores/category-bars";
import { HealthRing } from "@/components/reports/health-ring";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { routes } from "@/config/routes";
import { Button } from "@/components/ui/button";
import { formatNumber, formatRelativeTime } from "@/lib/format";
import { brandKitHasContent, needsBrandKit } from "@/lib/brand/freshness";
import { contactsChecked } from "@/lib/contacts/freshness";
import { collectContacts, type FoundContact } from "@/lib/leads/contacts";
import { bestReach, leadSiteNeed, opportunityParts } from "@/lib/leads/opportunity";
import { chainBrand } from "@/lib/leads/chains";
import { WEBSITE_HEALTH_LABEL, websiteHealth } from "@/lib/scores/website-health";
import { reachChannels, reachStatus } from "@/lib/leads/reach";
import { leadPhones, markWhatsApp } from "@/lib/leads/whatsapp";
import { logChannelFor } from "@/lib/outreach/channels";
import { toInternational } from "@/lib/outreach/phone";
import { env } from "@/env";
import { getAi, isAiEnabled } from "@/server/ai";
import { getLeadDetail } from "@/server/leads/queries";
import { doNotContactBlockFor, listDoNotContactEntries } from "@/server/outreach/do-not-contact";
import { getLeadTemplates, loadTemplateSources } from "@/server/outreach/lead-templates";
import { getLeadMockup } from "@/server/mockups/mockups";
import { mockupStep, showsInterest } from "@/lib/mockups/interest";
import { LeadMenu } from "@/components/mockups/lead-menu";
import { MockupPrompt } from "@/components/mockups/mockup-prompt";
import { listOutreachLog } from "@/server/outreach/log";
import { getLeadMessages, getLeadOutreach } from "@/server/outreach/queries";
import { getLeadDeal } from "@/server/pipeline/queries";
import { getLatestLeadReport } from "@/server/reports/queries";
import { rescuePendingPreview } from "@/server/reports/rescue";
import { rescueQueuedScan } from "@/server/scan/rescue";
import type { StoredSignals } from "@/server/scan/store";
import { fileUrl } from "@/server/storage";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Lead" };

const nextStepDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export default async function LeadPage({ params }: PageProps<"/leads/[id]">) {
  const { id } = await params;
  const { user, workspace } = await requireWorkspace();
  // One round of reads: nothing here waits for another query.
  const [lead, report, outreach, deal, outreachLog, messages, blockEntries, templateSources, mockup] = await Promise.all([
    getLeadDetail(workspace.id, id),
    getLatestLeadReport(workspace.id, id),
    getLeadOutreach(workspace.id, id),
    getLeadDeal(workspace.id, id),
    listOutreachLog(workspace.id, id),
    getLeadMessages(workspace.id, id),
    listDoNotContactEntries(workspace.id),
    loadTemplateSources(workspace.id, user.id),
    getLeadMockup(workspace.id, id),
  ]);
  if (!lead) notFound();
  const blocked = doNotContactBlockFor(blockEntries, lead.business, lead.contacts);

  const { business, scan, brandKit } = lead;
  const reportUrl = report ? new URL(routes.report(report.slug), env.NEXT_PUBLIC_APP_URL).toString() : null;
  const mockupUrl = mockup ? new URL(routes.mockup(mockup.slug), env.NEXT_PUBLIC_APP_URL).toString() : null;
  const leadTemplates = await getLeadTemplates({ workspace, userId: user.id, lead, reportUrl, mockupUrl, log: outreachLog, sources: templateSources });
  // The mockup is promoted only once the lead shows interest; before that it's in the menu.
  const step = mockupStep(showsInterest({ stageKey: deal?.stage.key ?? null, stageKind: deal?.stage.kind ?? null, log: outreachLog }), mockup);
  const aiOn = isAiEnabled();
  if (scan?.status === "queued") await rescueQueuedScan(scan.id, workspace.id);
  const now = new Date();
  const scanning = scan?.status === "queued" || scan?.status === "running";
  if (report?.previewStatus === "pending") await rescuePendingPreview(report.id);
  const previewPending = report?.previewStatus === "pending";
  const completed = scan?.status === "completed" && scan.opportunityScore !== null;
  const signals = (scan?.signals ?? null) as StoredSignals | null;
  // Each phone gets its line type and WhatsApp level: confirmed only when the business publishes WhatsApp.
  const contacts = markWhatsApp(
    collectContacts({
      business,
      site: signals?.html ?? null,
      brand: brandKit ? { socials: brandKit.socials } : null,
      saved: lead.contacts,
    }),
    business.countryCode,
  );
  const reach = reachChannels(contacts, business.countryCode);
  const reachState = reachStatus(
    reach,
    contactsChecked(business.enrichedAt, reach.some((c) => c === "email" || c === "phone" || c === "whatsapp"), now),
  );
  const recipient = contacts.find((c) => c.type === "email")?.value ?? null;
  // The same inputs the stored score uses, so the breakdown adds up to the table's number.
  const bestChannel = bestReach({
    email: business.email,
    phone: business.phone,
    contacts: lead.contacts,
    hasSocial: (business.socials?.length ?? 0) > 0,
  });
  const siteNeed = leadSiteNeed({ hasWebsite: Boolean(business.website), categoryScores: completed ? scan.categoryScores : null });
  const scoreParts =
    siteNeed === null ? null : opportunityParts({ siteNeed, rating: business.rating, reviewCount: business.reviewCount, reach: bestChannel });
  // wa.me numbers are always international; other phones may be written the local way.
  const international = (c: FoundContact) =>
    c.type === "whatsapp" ? toInternational(`+${c.value.replace(/\D/g, "")}`, null) : toInternational(c.value, business.countryCode);
  // Only numbers the business publishes on WhatsApp get a WhatsApp button.
  const whatsappNumbers = [...new Set(contacts.filter((c) => c.whatsapp === "confirmed").flatMap((c) => international(c) ?? []))];
  const phoneContact = contacts.find((c) => c.type === "phone") ?? contacts.find((c) => c.type === "whatsapp") ?? null;
  // A phone but no email: chat messages and a call script instead of emails.
  const phoneOnly = !recipient && phoneContact !== null && !blocked;
  const channels = {
    whatsapp: whatsappNumbers,
    socials: contacts.flatMap((c) =>
      c.type === "social" && (c.label === "instagram" || c.label === "facebook")
        ? [{ network: c.label as "instagram" | "facebook", url: c.value }]
        : [],
    ),
  };
  const emails = contacts.filter((c) => c.type === "email").map((c) => c.value);
  const phones: LeadPhone[] = leadPhones(contacts, business.countryCode);
  // The outreach log starts on the channel the panel starts on: confirmed WhatsApp, then email, then a call.
  const logChannel = logChannelFor({
    emails: emails.length,
    phones,
    socials: channels.socials,
    forms: contacts.filter((c) => c.type === "form").length,
    hasAddress: Boolean(business.address),
  });
  const locked = !business.website && !lead.lead.unlockedAt;
  // The same number the report and PDF show, from the scan's stored bars.
  const health = websiteHealth(scan?.categoryScores);
  const raw = business.raw as { brand?: unknown } | null;
  const chain = chainBrand({
    name: business.name,
    domain: business.domain,
    city: business.city,
    brand: typeof raw?.brand === "string" ? raw.brand : null,
  });
  // A scanned site gets its report link made on the first visit, so templates can include it.
  const reportPending = completed && Boolean(business.website) && (!report || report.scanId !== scan.id);
  // Brand kits are looked up here, for scanned leads someone opens, not during scans; the report waits for it.
  const brandPending = completed && needsBrandKit({ hasWebsite: Boolean(business.website), kitUpdatedAt: brandKit?.updatedAt ?? null }, now);
  const outreachSection = (
    <section data-detail-tab="contact" aria-labelledby="outreach-heading" className="flex flex-col gap-3">
      <h2 id="outreach-heading" className="text-sm font-medium">
        Outreach
      </h2>
      <TemplatesPanel
        leadId={lead.lead.id}
        emails={emails}
        phones={phones}
        socials={channels.socials}
        forms={contacts.filter((c) => c.type === "form").map((c) => c.value)}
        visit={business.address ? { name: business.name, address: business.address } : null}
        locked={locked}
        unreachable={reachState === "none"}
        chain={chain}
        blocked={blocked?.value ?? null}
        senderIncomplete={leadTemplates.senderIncomplete}
        reportPending={reportPending}
      />
      {brandPending ? (
        <AutoBrandKit leadId={lead.lead.id} createReport={reportPending} />
      ) : reportPending ? (
        <AutoReport leadId={lead.lead.id} />
      ) : null}
      {!aiOn ? null : phoneOnly ? (
        <MessagesPanel
          key={messages?.createdAt.toISOString() ?? "none"}
          leadId={lead.lead.id}
          phone={international(phoneContact)}
          phoneLabel={phoneContact.value}
          whatsapp={whatsappNumbers[0] ?? null}
          aiConfigured={getAi() !== null}
          hasWebsite={Boolean(business.website)}
          messages={
            messages
              ? {
                  opener: messages.opener,
                  followUps: messages.followUps,
                  callScript: messages.callScript,
                  written: formatRelativeTime(messages.createdAt, now),
                }
              : null
          }
        />
      ) : (
        <OutreachPanel
          key={outreach?.createdAt.toISOString() ?? "none"}
          leadId={lead.lead.id}
          recipient={recipient}
          aiConfigured={getAi() !== null}
          channels={channels}
          senderName={workspace.ctaName?.trim() || user.name?.trim() || workspace.name}
          hasWebsite={Boolean(business.website)}
          blocked={blocked?.value ?? null}
          outreach={
            outreach
              ? {
                  initial: outreach.initial,
                  followUps: outreach.followUps,
                  written: formatRelativeTime(outreach.createdAt, now),
                }
              : null
          }
        />
      )}
      <h3 className="pt-2 text-sm font-medium">Outreach log</h3>
      <OutreachLog
        leadId={lead.lead.id}
        today={now.toISOString().slice(0, 10)}
        blockValue={recipient ?? business.domain}
        defaultChannel={logChannel}
        entries={outreachLog.map((entry) => ({
          id: entry.id,
          channel: entry.channel,
          status: entry.status,
          note: entry.note,
          when: formatRelativeTime(entry.createdAt, now),
          followUp: entry.followUpAt ? nextStepDate.format(entry.followUpAt) : null,
          actorName: entry.actorName,
        }))}
      />
    </section>
  );

  // Do not contact: no shortcuts to message or call. A locked lead keeps its listed phone only.
  const barWhatsapp = blocked || locked ? null : (whatsappNumbers[0] ?? null);
  const barPhone = blocked || !phoneContact ? null : (international(phoneContact) ?? phoneContact.value);

  return (
    <>
    <Container size="xl" className="flex flex-col gap-8 py-8">
      <div className="flex flex-col gap-4">
        <PageTrail
          back={{ href: routes.leads, label: "Leads" }}
          crumbs={[{ label: "Leads", href: routes.leads }, { label: business.name }]}
        />
        <PageHeader help="scan"
          title={business.name}
          description={
            <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
              {business.website ? (
                <a
                  href={business.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-foreground hover:underline"
                >
                  <Globe className="size-3.5" aria-hidden="true" />
                  {business.domain}
                  <ExternalLink className="size-3" aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              ) : (
                <NoWebsiteBadge />
              )}
              {reach.length > 0 ? <ContactFoundBadge /> : null}
              {chain ? (
                <Badge variant="outline" className="gap-1 font-normal text-foreground">
                  <Store className="size-3" aria-hidden="true" />
                  {chain} branch
                </Badge>
              ) : null}
              {[business.category, business.city].filter(Boolean).join(" · ") || null}
              {business.rating !== null ? (
                <span className="inline-flex items-center gap-1">
                  <Star className="size-3.5 fill-warning text-warning" aria-hidden="true" />
                  <span className="num">{business.rating.toFixed(1)}</span>
                  {business.reviewCount !== null ? (
                    <span className="num">({formatNumber(business.reviewCount)})</span>
                  ) : null}
                </span>
              ) : null}
            </span>
          }
          actions={
            <div className="flex items-center gap-2">
              {completed && business.website ? (
                <ScanLeadButton leadIds={[lead.lead.id]} size="default">
                  Scan again
                </ScanLeadButton>
              ) : null}
              <LeadMenu leadId={lead.lead.id} hasMockup={mockup !== null} />
            </div>
          }
        />
      </div>

      <TemplateDraftsProvider
        leadId={lead.lead.id}
        templates={leadTemplates.templates}
        values={leadTemplates.values}
        tone={leadTemplates.tone}
        recommended={leadTemplates.recommended}
        sendable={!locked && !blocked}
        countryCode={business.countryCode}
      >
      <LeadMobileTabs>
      <div data-detail-tab="contact">
        {reachState === "unchecked" && !business.website ? (
          <AutoContactCheck leadId={lead.lead.id} />
        ) : (
          <HowToReach channels={reach} status={reachState} />
        )}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          {step && !blocked ? (
            <div data-detail-tab="redesign">
              <MockupPrompt leadId={lead.lead.id} step={step} atProposal={deal ? deal.stage.kind !== "open" || deal.stage.key === "proposal" : false} />
            </div>
          ) : null}
          {!business.website ? (
            <>
              <div data-detail-tab="score">
                <NoWebsiteSummary
                  score={lead.lead.opportunityScore}
                  reviewCount={business.reviewCount}
                  hasSocial={contacts.some((c) => c.type === "social")}
                />
              </div>
              {outreachSection}
            </>
          ) : !scan && !scanTarget(business) ? (
            <Card data-detail-tab="score">
              <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
                <p className="font-medium">Scout can&apos;t scan this website</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  {business.website} isn&apos;t a public web address, so there is nothing to audit. No credit was used.
                </p>
              </CardContent>
            </Card>
          ) : !scan ? (
            <Card data-detail-tab="score">
              <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
                <Spinner className="size-5" />
                <p className="font-medium">Starting the website scan</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  The first scan of a lead uses 1 credit. It checks speed, mobile, search, design and more.
                </p>
                <AutoScan leadId={lead.lead.id} />
              </CardContent>
            </Card>
          ) : scanning ? (
            <Card data-detail-tab="score">
              <CardContent className="flex flex-col items-center gap-3 py-12 text-center" role="status">
                <Spinner className="size-5" />
                <p className="font-medium">Scanning {business.domain}</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  Loading the site on desktop and mobile, running Google PageSpeed and checking links. This usually
                  takes under a minute.
                </p>
              </CardContent>
            </Card>
          ) : scan.status === "failed" ? (
            <div data-detail-tab="score" role="alert" className="flex flex-col items-center gap-4 rounded-lg border px-6 py-12 text-center">
              <div className="flex size-10 items-center justify-center rounded-lg bg-danger-subtle">
                <AlertTriangle className="size-5 text-danger" aria-hidden="true" />
              </div>
              <div className="flex max-w-sm flex-col gap-1">
                <p className="font-medium">The scan didn&apos;t finish</p>
                <p className="text-sm text-muted-foreground">{scan.error ?? "Something went wrong."}</p>
              </div>
              <ScanLeadButton leadIds={[lead.lead.id]} size="default">
                Try again
              </ScanLeadButton>
            </div>
          ) : completed ? (
            <>
              <Card data-detail-tab="score">
                <CardHeader>
                  <CardTitle>{WEBSITE_HEALTH_LABEL}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-6 sm:flex-row sm:items-center">
                  {health !== null ? <HealthRing score={health} size={112} animateIn className="self-center" /> : null}
                  <div className="min-w-0 flex-1">
                    <CategoryBars scores={scan.categoryScores ?? {}} />
                  </div>
                </CardContent>
              </Card>
              <section data-detail-tab="issues" aria-labelledby="screenshots-heading" className="flex flex-col gap-3">
                <h2 id="screenshots-heading" className="text-sm font-medium">
                  Screenshots
                </h2>
                <SiteScreenshots desktop={fileUrl(scan.screenshotDesktopKey)} mobile={fileUrl(scan.screenshotMobileKey)} />
              </section>
              <section data-detail-tab="issues" aria-labelledby="issues-heading" className="flex flex-col gap-3">
                <h2 id="issues-heading" className="text-sm font-medium">
                  Issues <span className="num text-muted-foreground">{scan.issues.length}</span>
                </h2>
                {scan.issues.length > 0 ? (
                  <IssuesList issues={scan.issues} />
                ) : (
                  <p className="rounded-lg border px-4 py-6 text-sm text-muted-foreground">
                    No problems found. This site is in good shape, so it is probably not worth a pitch.
                  </p>
                )}
              </section>
              {outreachSection}
              {scan.completedAt ? (
                <p data-detail-tab="score" className="text-xs text-muted-foreground">
                  Scanned {formatRelativeTime(scan.completedAt, now)}. Scans are reused for 14 days.
                </p>
              ) : null}
            </>
          ) : null}
        </div>
        {!completed ? (
          <>
            <p data-detail-tab="issues" className="md:hidden rounded-lg border p-4 text-sm text-muted-foreground">
              Findings appear here after the website scan is complete.
            </p>
            {!step ? (
              <p data-detail-tab="redesign" className="md:hidden rounded-lg border p-4 text-sm text-muted-foreground">
                A redesign preview is available after a website scan.
              </p>
            ) : null}
          </>
        ) : null}

        <aside className="flex flex-col gap-6" aria-label="Lead details">
          {scoreParts ? (
            <Card data-detail-tab="score">
              <CardHeader>
                <CardTitle>Opportunity Score</CardTitle>
              </CardHeader>
              <CardContent>
                <OpportunityBreakdown
                  parts={scoreParts}
                  reach={bestChannel}
                  hasWebsite={Boolean(business.website)}
                  health={completed ? health : null}
                  rating={business.rating}
                  reviewCount={business.reviewCount}
                />
              </CardContent>
            </Card>
          ) : null}
          {completed ? (
            <Card data-detail-tab="redesign">
              <CardHeader>
                <CardTitle>Audit report</CardTitle>
              </CardHeader>
              <CardContent>
                <ReportPanel
                  leadId={lead.lead.id}
                  canRewrite={aiOn}
                  report={
                    report
                      ? {
                          id: report.id,
                          url: reportUrl!,
                          pdfUrl: routes.reportPdf(report.slug),
                          previewStatus: report.previewStatus,
                          viewCount: report.viewCount,
                          lastViewed: report.lastViewedAt ? formatRelativeTime(report.lastViewedAt, now) : null,
                          outdated: report.scanId !== scan.id,
                        }
                      : null
                  }
                />
              </CardContent>
            </Card>
          ) : null}
          <Card data-detail-tab="pitch">
            <CardHeader>
              <CardTitle>Pipeline</CardTitle>
            </CardHeader>
            <CardContent>
              <LeadPipelinePanel
                leadId={lead.lead.id}
                deal={
                  deal
                    ? {
                        stageName: deal.stage.name,
                        stageKind: deal.stage.kind,
                        valueCents: deal.deal.valueCents,
                        currency: deal.deal.currency,
                        nextStep: deal.deal.nextStep,
                        nextStepDate: deal.deal.nextStepAt ? nextStepDate.format(deal.deal.nextStepAt) : null,
                      }
                    : null
                }
              />
            </CardContent>
          </Card>
          <Card data-detail-tab="pitch">
            <CardHeader>
              <CardTitle>Quote</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-start gap-3">
              <p className="text-sm text-muted-foreground">
                {business.website
                  ? "Line items for each weak area the audit found, priced at your hourly rate."
                  : "A starter site with pages for this kind of business, priced at your hourly rate."}
              </p>
              <Button asChild variant="outline" size="sm">
                <Link href={routes.leadQuote(lead.lead.id)}>
                  <Calculator aria-hidden="true" />
                  Price this job
                </Link>
              </Button>
            </CardContent>
          </Card>
          <Card data-detail-tab="contact">
            <CardHeader>
              <CardTitle>Contacts found</CardTitle>
            </CardHeader>
            <CardContent>
              <ContactsPanel contacts={contacts} countryCode={business.countryCode} businessName={business.name} />
            </CardContent>
          </Card>
          {brandKit && brandKitHasContent(brandKit) ? (
            <Card data-detail-tab="contact">
              <CardHeader>
                <CardTitle>Brand kit</CardTitle>
              </CardHeader>
              <CardContent>
                <BrandKitPanel kit={brandKit} />
              </CardContent>
            </Card>
          ) : null}
          <Card data-detail-tab="pitch">
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <LeadNotes leadId={lead.lead.id} initialNotes={lead.lead.notes} />
            </CardContent>
          </Card>
          <Card data-detail-tab="pitch">
            <CardHeader>
              <CardTitle>Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <ActivityTimeline events={lead.events} now={now} />
            </CardContent>
          </Card>
        </aside>
      </div>
      </LeadMobileTabs>
      </TemplateDraftsProvider>
      <ScanWatcher active={scanning || previewPending} />
      <div aria-hidden="true" className="h-16 md:hidden" />
    </Container>
    <LeadActionBar leadId={lead.lead.id} name={business.name} whatsapp={barWhatsapp} phone={barPhone} inPipeline={Boolean(deal)} />
    </>
  );
}
