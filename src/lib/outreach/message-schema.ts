import { z } from "zod";
import { MESSAGE_LIMITS } from "@/config/outreach";

const body = z.string().trim().min(20).max(MESSAGE_LIMITS.body + 40);
const part = z.string().trim().min(10).max(MESSAGE_LIMITS.callScriptPart);

/** A phone lead's outreach as the model writes it: a short opener, two follow ups and a call script. */
export const messageCopySchema = z.object({
  opener: body,
  followUps: z.array(body).length(2),
  callScript: z.object({ opening: part, offer: part, priceAnswer: part }),
});

export type MessageCopy = z.infer<typeof messageCopySchema>;

/** Lenient parse of model output: extra follow ups are dropped. Over-long text fails and is retried. */
export const modelMessageCopySchema = z
  .object({
    opener: z.string(),
    followUps: z.array(z.string()).transform((items) => items.slice(0, 2)),
    callScript: z.object({ opening: z.string(), offer: z.string(), priceAnswer: z.string() }),
  })
  .pipe(messageCopySchema);
