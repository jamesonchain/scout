import { relations } from "drizzle-orm";
import { accounts } from "./accounts";
import { auditLog } from "./audit-log";
import { brandKits } from "./brand-kits";
import { businesses } from "./businesses";
import { creditLedger } from "./credit-ledger";
import { deals } from "./deals";
import { emailDrafts } from "./email-drafts";
import { issues } from "./issues";
import { leadEvents } from "./lead-events";
import { leads } from "./leads";
import { members } from "./members";
import { orders } from "./orders";
import { pipelineStages } from "./pipeline-stages";
import { plans } from "./plans";
import { proposals } from "./proposals";
import { reports } from "./reports";
import { scans } from "./scans";
import { searchResults } from "./search-results";
import { searches } from "./searches";
import { sessions } from "./sessions";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const usersRelations = relations(users, ({ many }) => ({
  memberships: many(members, { relationName: "member_user" }),
  ownedWorkspaces: many(workspaces),
  sessions: many(sessions),
  accounts: many(accounts),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
}));

export const workspacesRelations = relations(workspaces, ({ one, many }) => ({
  owner: one(users, { fields: [workspaces.ownerId], references: [users.id] }),
  plan: one(plans, { fields: [workspaces.planId], references: [plans.id] }),
  members: many(members),
  searches: many(searches),
  leads: many(leads),
  stages: many(pipelineStages),
  deals: many(deals),
  orders: many(orders),
  creditLedger: many(creditLedger),
  auditLog: many(auditLog),
}));

export const membersRelations = relations(members, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [members.workspaceId],
    references: [workspaces.id],
  }),
  user: one(users, {
    fields: [members.userId],
    references: [users.id],
    relationName: "member_user",
  }),
}));

export const searchesRelations = relations(searches, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [searches.workspaceId],
    references: [workspaces.id],
  }),
  leads: many(leads),
  results: many(searchResults),
}));

export const searchResultsRelations = relations(searchResults, ({ one }) => ({
  search: one(searches, { fields: [searchResults.searchId], references: [searches.id] }),
  lead: one(leads, { fields: [searchResults.leadId], references: [leads.id] }),
}));

export const businessesRelations = relations(businesses, ({ one, many }) => ({
  scans: many(scans),
  brandKit: one(brandKits),
  leads: many(leads),
}));

export const scansRelations = relations(scans, ({ one, many }) => ({
  business: one(businesses, {
    fields: [scans.businessId],
    references: [businesses.id],
  }),
  issues: many(issues),
}));

export const issuesRelations = relations(issues, ({ one }) => ({
  scan: one(scans, { fields: [issues.scanId], references: [scans.id] }),
}));

export const brandKitsRelations = relations(brandKits, ({ one }) => ({
  business: one(businesses, {
    fields: [brandKits.businessId],
    references: [businesses.id],
  }),
}));

export const leadsRelations = relations(leads, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [leads.workspaceId],
    references: [workspaces.id],
  }),
  business: one(businesses, {
    fields: [leads.businessId],
    references: [businesses.id],
  }),
  search: one(searches, { fields: [leads.searchId], references: [searches.id] }),
  latestScan: one(scans, { fields: [leads.latestScanId], references: [scans.id] }),
  events: many(leadEvents),
  searchResults: many(searchResults),
  deals: many(deals),
  reports: many(reports),
  emailDrafts: many(emailDrafts),
}));

export const leadEventsRelations = relations(leadEvents, ({ one }) => ({
  lead: one(leads, { fields: [leadEvents.leadId], references: [leads.id] }),
  actor: one(users, { fields: [leadEvents.actorId], references: [users.id] }),
}));

export const pipelineStagesRelations = relations(pipelineStages, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [pipelineStages.workspaceId],
    references: [workspaces.id],
  }),
  deals: many(deals),
}));

export const dealsRelations = relations(deals, ({ one, many }) => ({
  lead: one(leads, { fields: [deals.leadId], references: [leads.id] }),
  stage: one(pipelineStages, {
    fields: [deals.stageId],
    references: [pipelineStages.id],
  }),
  proposals: many(proposals),
}));

export const proposalsRelations = relations(proposals, ({ one }) => ({
  deal: one(deals, { fields: [proposals.dealId], references: [deals.id] }),
  lead: one(leads, { fields: [proposals.leadId], references: [leads.id] }),
  workspace: one(workspaces, {
    fields: [proposals.workspaceId],
    references: [workspaces.id],
  }),
}));

export const reportsRelations = relations(reports, ({ one }) => ({
  lead: one(leads, { fields: [reports.leadId], references: [leads.id] }),
  scan: one(scans, { fields: [reports.scanId], references: [scans.id] }),
  workspace: one(workspaces, {
    fields: [reports.workspaceId],
    references: [workspaces.id],
  }),
}));

export const emailDraftsRelations = relations(emailDrafts, ({ one }) => ({
  lead: one(leads, { fields: [emailDrafts.leadId], references: [leads.id] }),
  report: one(reports, { fields: [emailDrafts.reportId], references: [reports.id] }),
}));

export const ordersRelations = relations(orders, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [orders.workspaceId],
    references: [workspaces.id],
  }),
  plan: one(plans, { fields: [orders.planId], references: [plans.id] }),
}));

export const creditLedgerRelations = relations(creditLedger, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [creditLedger.workspaceId],
    references: [workspaces.id],
  }),
  order: one(orders, { fields: [creditLedger.orderId], references: [orders.id] }),
}));

export const auditLogRelations = relations(auditLog, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [auditLog.workspaceId],
    references: [workspaces.id],
  }),
}));
