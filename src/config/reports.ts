/** Run a pending preview in the app if the job runner has not finished it by then. */
export const REPORT_PREVIEW_RESCUE_AFTER_MS = 90_000;

/** Views from the same browser within this window count once. */
export const REPORT_VIEW_DEDUPE_MS = 30 * 60 * 1000;

/** Issues shown on a public report, most severe first. */
export const REPORT_TOP_ISSUES = 6;
