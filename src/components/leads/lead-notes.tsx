"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { saveLeadNotesAction } from "@/app/(app)/leads/actions";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { NOTES_MAX } from "@/lib/validation/leads";

/** Private notes about a lead, visible to the workspace only. */
export function LeadNotes({ leadId, initialNotes }: { leadId: string; initialNotes: string | null }) {
  const [saved, setSaved] = useState(initialNotes ?? "");
  const [notes, setNotes] = useState(initialNotes ?? "");
  const [pending, startTransition] = useTransition();
  const dirty = notes.trim() !== saved.trim();

  const save = () => {
    const previous = saved;
    setSaved(notes);
    startTransition(async () => {
      const result = await saveLeadNotesAction({ leadId, notes });
      if (!result.ok) {
        setSaved(previous);
        toast.error(result.error ?? "Could not save the notes.");
      }
    });
  };

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <label htmlFor="lead-notes" className="sr-only">
        Notes
      </label>
      <Textarea
        id="lead-notes"
        value={notes}
        maxLength={NOTES_MAX}
        rows={5}
        placeholder="Who you spoke to, what they care about, when to follow up…"
        onChange={(e) => setNotes(e.target.value)}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && dirty) {
            e.preventDefault();
            save();
          }
        }}
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground" aria-live="polite">
          {pending ? "Saving…" : dirty ? "Unsaved changes" : saved ? "Saved" : "Only your workspace can see notes."}
        </span>
        <Button type="submit" size="sm" variant="outline" disabled={!dirty || pending}>
          {pending ? <Spinner /> : null}
          Save notes
        </Button>
      </div>
    </form>
  );
}
