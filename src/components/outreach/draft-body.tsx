"use client";

import { Pencil } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { saveDraftBodyAction } from "@/app/(app)/leads/outreach-actions";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  draftId: string;
  body: string;
  /** Called with the new body as soon as the user saves, and with the old one if saving fails. */
  onChange: (body: string) => void;
  label: string;
};

/** Shows a draft and lets the user edit it in place. Saves optimistically. */
export function DraftBody({ draftId, body, onChange, label }: Props) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(body);
  const [, startSave] = useTransition();
  const fieldId = useId();

  const save = () => {
    const next = value.trim();
    if (next === body) {
      setEditing(false);
      return;
    }
    const previous = body;
    onChange(next);
    setEditing(false);
    startSave(async () => {
      const result = await saveDraftBodyAction(draftId, next);
      if (!result.ok) {
        onChange(previous);
        setValue(previous);
        toast.error(result.error);
      }
    });
  };

  if (editing) {
    return (
      <div className="flex flex-col gap-2">
        <label htmlFor={fieldId} className="sr-only">
          Edit the {label}
        </label>
        <Textarea
          id={fieldId}
          value={value}
          autoFocus
          rows={Math.min(24, Math.max(8, value.split("\n").length + 2))}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              save();
            } else if (e.key === "Escape") {
              e.preventDefault();
              setValue(body);
              setEditing(false);
            }
          }}
          className="text-sm leading-6"
        />
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={save}>
            Save
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setValue(body);
              setEditing(false);
            }}
          >
            Cancel
          </Button>
          <span className="ml-auto hidden text-xs text-muted-foreground sm:inline">
            <Kbd>⌘</Kbd> <Kbd>Enter</Kbd> to save
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="group relative rounded-md border bg-muted/30">
      <p className="px-4 py-3 pr-12 text-sm leading-6 whitespace-pre-wrap">{body}</p>
      <Button
        size="icon-sm"
        variant="ghost"
        className="absolute top-2 right-2"
        aria-label={`Edit the ${label}`}
        onClick={() => {
          setValue(body);
          setEditing(true);
        }}
      >
        <Pencil aria-hidden="true" />
      </Button>
    </div>
  );
}
