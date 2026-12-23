import "server-only";
import { buildMessagePrompt, MESSAGE_SYSTEM_PROMPT } from "@/lib/outreach/message-prompt";
import { messageCopySchema, type MessageCopy, modelMessageCopySchema } from "@/lib/outreach/message-schema";
import type { OutreachPromptInput } from "@/lib/outreach/prompt";
import { AiError, aiCostRecorder, generateObject, getAi } from "@/server/ai";

/**
 * Has the AI write a phone lead's WhatsApp or SMS opener, two follow ups
 * and a 30 second call script from the same facts as its emails. Throws
 * AiError when AI is not configured or the model fails twice.
 */
export async function writeMessageCopy(input: OutreachPromptInput & { workspaceId: string; leadId: string }): Promise<MessageCopy> {
  const ai = getAi();
  if (!ai) throw new AiError("AI is not configured. Set AI_API_KEY to write messages.", false);

  return generateObject({
    provider: ai,
    schema: modelMessageCopySchema,
    modelSchema: messageCopySchema,
    system: MESSAGE_SYSTEM_PROMPT,
    prompt: buildMessagePrompt(input),
    maxOutputTokens: 1_200,
    temperature: 0.7,
    onCost: aiCostRecorder({
      operation: "outreach_messages",
      workspaceId: input.workspaceId,
      referenceType: "lead",
      referenceId: input.leadId,
    }),
  });
}
