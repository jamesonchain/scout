"use client";

import { Clock } from "lucide-react";
import { DraftActions } from "./draft-actions";
import { DraftBody } from "./draft-body";

type Props = {
  index: number;
  delayDays: number;
  draft: { id: string; subject: string; body: string };
  recipient: string | null;
  onBodyChange: (body: string) => void;
  onOpenEmail?: () => void;
};

/** One follow up: when to send it, its threaded subject and the email. */
export function FollowUpCard({ index, delayDays, draft, recipient, onBodyChange, onOpenEmail }: Props) {
  const label = `follow up ${index}`;
  return (
    <article className="flex flex-col gap-3 rounded-lg border p-4" aria-labelledby={`follow-up-${index}`}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h4 id={`follow-up-${index}`} className="text-sm font-medium">
          Follow up {index}
        </h4>
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Clock className="size-3.5" aria-hidden="true" />
          <span>
            <span className="num">{delayDays}</span> days later if there&apos;s no reply
          </span>
        </span>
      </header>
      <p className="truncate text-sm text-muted-foreground">
        <span className="sr-only">Subject: </span>
        {draft.subject}
      </p>
      <DraftBody draftId={draft.id} body={draft.body} onChange={onBodyChange} label={label} />
      <DraftActions
        subject={draft.subject}
        body={draft.body}
        recipient={recipient}
        label={label}
        onOpenEmail={onOpenEmail}
      />
    </article>
  );
}
