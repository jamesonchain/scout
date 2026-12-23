import { enrichContactsFunction } from "./enrich-contacts";
import { generateReportPreviewFunction } from "./generate-report-preview";
import { grantYearlyCreditsFunction } from "./grant-yearly-credits";
import { runScanFunction } from "./run-scan";
import { runSearchFunction } from "./run-search";
import { sendDealRemindersFunction } from "./send-deal-reminders";

/** Every Inngest function Scout serves. */
export const functions = [
  runSearchFunction,
  runScanFunction,
  enrichContactsFunction,
  generateReportPreviewFunction,
  sendDealRemindersFunction,
  grantYearlyCreditsFunction,
];
