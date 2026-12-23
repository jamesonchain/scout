import "server-only";
import { buildOutreachPrompt, type OutreachPromptInput, outreachSystemPrompt } from "@/lib/outreach/prompt";
import { modelOutreachCopySchema, outreachCopySchema, type OutreachCopy } from "@/lib/outreach/schema";
import { AiError, aiCostRecorder, generateObject, getAi } from "@/server/ai";

/**
 * Has the AI write a lead's subject lines, three first emails and two
 * follow ups from the real audit findings. Throws AiError when AI is not
 * configured or the model fails twice. Bodies still hold the report link
 * and sender name placeholders.
 */
export async function writeOutreachCopy(
  input: OutreachPromptInput & { workspaceId: string; leadId: string },
): Promise<OutreachCopy> {
  const ai = getAi();
  if (!ai) throw new AiError("AI is not configured. Set AI_API_KEY to write outreach emails.", false);

  return generateObject({
    provider: ai,
    schema: modelOutreachCopySchema,
    modelSchema: outreachCopySchema,
    system: outreachSystemPrompt(input),
    prompt: buildOutreachPrompt(input),
    maxOutputTokens: 2_400,
    temperature: 0.7,
    onCost: aiCostRecorder({
      operation: "outreach_drafts",
      workspaceId: input.workspaceId,
      referenceType: "lead",
      referenceId: input.leadId,
    }),
  });
}
