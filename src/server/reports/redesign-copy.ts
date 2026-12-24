import "server-only";
import {
  buildRedesignPrompt,
  modelRedesignCopySchema,
  REDESIGN_SYSTEM_PROMPT,
  redesignCopySchema,
  type RedesignCopy,
} from "@/lib/reports/redesign-copy";
import { prepareSiteText } from "@/lib/reports/site-text";
import { templateRedesignCopy } from "@/lib/reports/redesign-template";
import { AiError, aiCostRecorder, generateObject, getAi, isAiEnabled } from "@/server/ai";

export type WriteRedesignCopyInput = {
  businessName: string;
  category: string | null;
  city: string | null;
  /** The scraped home page as markdown, when the scan kept one. */
  markdown: string | null;
  workspaceId: string;
  reportId: string;
};

/**
 * Has the AI write the redesign preview's hero and services copy from the
 * prospect's real site content. Throws AiError when AI is not configured or
 * the model fails twice.
 */
export async function writeRedesignCopy(input: WriteRedesignCopyInput): Promise<RedesignCopy> {
  // With AI off the preview still gets honest copy, from the listing alone.
  if (!isAiEnabled()) return templateRedesignCopy(input);
  const ai = getAi();
  if (!ai) throw new AiError("AI is not configured. Set AI_API_KEY to write redesign copy.", false);

  return generateObject({
    provider: ai,
    schema: modelRedesignCopySchema,
    modelSchema: redesignCopySchema,
    system: REDESIGN_SYSTEM_PROMPT,
    prompt: buildRedesignPrompt({
      businessName: input.businessName,
      category: input.category,
      city: input.city,
      siteText: input.markdown ? prepareSiteText(input.markdown) : "",
    }),
    maxOutputTokens: 800,
    temperature: 0.6,
    onCost: aiCostRecorder({
      operation: "redesign_copy",
      workspaceId: input.workspaceId,
      referenceType: "report",
      referenceId: input.reportId,
    }),
  });
}
