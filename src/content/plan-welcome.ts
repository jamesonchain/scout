import { getPlan, type PlanId } from "@/config/plans";
import { routes } from "@/config/routes";

export type PaidPlanWelcomeId = Exclude<PlanId, "trial">;

export type WelcomeBenefit = { title: string; detail: string };
export type WelcomeStep = { label: string; href: string };

export type PlanWelcome = {
  /** "Welcome to Scout Pro", or for a top up, what was added. */
  title: string;
  /** One sentence under the title; the credits line is added by whoever shows it. */
  intro: string;
  benefits: WelcomeBenefit[];
  /** The first thing to do, then one more that makes the most of this plan. */
  steps: [WelcomeStep, WelcomeStep];
};

const count = (n: number) => n.toLocaleString("en-US");

/**
 * What a buyer gets, said after they pay: the dialog on their return from
 * checkout and the welcome email both read this, so they always agree with
 * src/config/plans.ts and the pricing page.
 */
export function planWelcome(planId: PaidPlanWelcomeId): PlanWelcome {
  const plan = getPlan(planId);
  const search = { label: "Start a search", href: routes.newSearch };
  const leads = `${count(plan.credits)} lead credits`;

  switch (planId) {
    case "starter":
      return {
        title: "Welcome to Scout Starter",
        intro: "Everything you need to find businesses with weak websites and win them as clients.",
        benefits: [
          { title: `${leads}, yours to keep`, detail: "Paid once and never expire. One credit opens a lead: its scan, report and pitch." },
          { title: "Clean audit reports", detail: "Share reports without the trial watermark, in the business's own colors." },
          { title: "Ready to send outreach", detail: "Emails, WhatsApp and SMS messages and a call script, filled with each lead's details." },
          { title: "CRM export with contacts", detail: "Export your pipeline leads with contacts, scores and report links for HubSpot, Pipedrive or Google Sheets." },
        ],
        steps: [search, { label: "Set up your sender profile", href: routes.settingsOutreach }],
      };
    case "pro_monthly":
    case "pro_yearly":
      return {
        title: "Welcome to Scout Pro",
        intro: "Scout now works like part of your studio: your brand on every report, and proposals clients can accept online.",
        benefits: [
          {
            title: `${count(plan.credits)} lead credits every month`,
            detail:
              planId === "pro_yearly"
                ? "Added each month of your year. Credits you don't use roll over."
                : "Added each time your plan renews. Credits you don't use roll over.",
          },
          { title: "White label reports", detail: "Your logo and colors on every audit report and PDF, with Scout's name removed." },
          { title: "Proposals with online accept", detail: "Send a priced proposal; when the client accepts, the deal is marked won." },
          { title: "Everything in Starter", detail: "Ready to send outreach, follow up reminders and CRM export with contacts." },
        ],
        steps: [search, { label: "Add your logo and colors", href: routes.settingsBranding }],
      };
    case "agency":
      return {
        title: "Welcome to Scout Agency",
        intro: "Room for your whole team to find, pitch and close clients under your agency's name.",
        benefits: [
          { title: `${leads}, yours to keep`, detail: "Paid once and never expire, shared by everyone in the workspace." },
          { title: `${plan.seats} seats for your team`, detail: "Invite teammates to search, scan and run the pipeline with you." },
          { title: "White label reports and proposals", detail: "Your agency's logo and colors on reports, PDFs and proposals." },
          { title: "Everything in Starter", detail: "Ready to send outreach, follow up reminders and CRM export with contacts." },
        ],
        steps: [search, { label: "Invite your team", href: routes.settingsTeam }],
      };
    case "topup":
      return {
        title: `${count(plan.credits)} more leads are ready`,
        intro: "Your top up is in your workspace, added to the credits you already had.",
        benefits: [
          { title: `${leads} added`, detail: "They never expire and work on any plan." },
          { title: "Same plan, more reach", detail: "Your plan's features stay exactly as they were." },
        ],
        steps: [search, { label: "Open your leads", href: routes.leads }],
      };
  }
}
