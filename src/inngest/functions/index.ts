import { runScanFunction } from "./run-scan";
import { runSearchFunction } from "./run-search";

/** Every Inngest function Scout serves. */
export const functions = [runSearchFunction, runScanFunction];
