import { z } from "zod";
import { OUTREACH_LIMITS, SUBJECT_COUNT } from "@/config/outreach";
import { clipText } from "@/lib/clip-text";

const body = (max: number) => z.string().trim().min(40).max(max);

/** Outreach copy as Scout stores it: five subjects, three first emails and two follow ups. */
export const outreachCopySchema = z.object({
  subjects: z.array(z.string().trim().min(3).max(OUTREACH_LIMITS.subject)).length(SUBJECT_COUNT),
  emails: z.object({
    friendly: body(OUTREACH_LIMITS.initialBody),
    direct: body(OUTREACH_LIMITS.initialBody),
    expert: body(OUTREACH_LIMITS.initialBody),
  }),
  followUps: z.array(body(OUTREACH_LIMITS.followUpBody)).length(2),
});

export type OutreachCopy = z.infer<typeof outreachCopySchema>;

/** Drops quotes, a trailing full stop and a "Subject:" label a model may add. */
function cleanSubject(value: string): string {
  return clipText(
    value
      .replace(/^\s*subject:\s*/i, "")
      .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")
      .replace(/\.$/, ""),
    OUTREACH_LIMITS.subject,
  );
}

/**
 * Parses model output leniently: subject lines are cleaned and clipped,
 * duplicates removed and extras dropped. Bodies are not clipped, because a
 * cut email reads badly; one that runs far too long fails and is retried.
 */
export const modelOutreachCopySchema = z
  .object({
    subjects: z
      .array(z.string())
      .transform((subjects) => {
        const seen = new Set<string>();
        return subjects
          .map(cleanSubject)
          .filter((s) => {
            const key = s.toLowerCase();
            if (s.length < 3 || seen.has(key)) return false;
            seen.add(key);
            return true;
          })
          .slice(0, SUBJECT_COUNT);
      }),
    emails: z.object({ friendly: z.string(), direct: z.string(), expert: z.string() }),
    followUps: z.array(z.string()).transform((items) => items.slice(0, 2)),
  })
  .pipe(outreachCopySchema);
