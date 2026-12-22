import { generateReportPreviewFunction } from "./generate-report-preview";
import { runScanFunction } from "./run-scan";
import { runSearchFunction } from "./run-search";
import { sendDealRemindersFunction } from "./send-deal-reminders";

/** Every Inngest function Scout serves. */
export const functions = [runSearchFunction, runScanFunction, generateReportPreviewFunction, sendDealRemindersFunction];
