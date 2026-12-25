import { CircleSlash, Contact, GlobeOff, type LucideIcon } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

function Flag({ icon: Icon, label, hint, className }: { icon: LucideIcon; label: string; hint: string; className: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span role="img" aria-label={label} className="inline-flex shrink-0 items-center">
          <Icon className={cn("size-3.5", className)} aria-hidden="true" />
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-60">
        <p className="font-medium">{label}</p>
        <p className="opacity-80">{hint}</p>
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * Small icons next to a lead's name, each with a tooltip and a spoken label:
 * no website (the strongest kind of lead), a way to reach the business, and
 * a category outside the search's niche when off niche leads are shown.
 */
export function LeadFlags({
  noWebsite,
  contactFound,
  offNiche = false,
  category,
}: {
  noWebsite: boolean;
  contactFound: boolean;
  offNiche?: boolean;
  category?: string | null;
}) {
  if (!noWebsite && !contactFound && !offNiche) return null;
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5">
      {noWebsite ? (
        <Flag icon={GlobeOff} label="No website" hint="Pitch a first website, not a redesign." className="text-brand" />
      ) : null}
      {contactFound ? (
        <Flag icon={Contact} label="Contact found" hint="Scout found a public email, phone, WhatsApp, Instagram or Facebook page, or contact form." className="text-success" />
      ) : null}
      {offNiche ? (
        <Flag
          icon={CircleSlash}
          label="Off niche"
          hint={`Listed as ${category ?? "another trade"}, which doesn't match the search.`}
          className="text-muted-foreground"
        />
      ) : null}
    </span>
  );
}
