import { Check } from "lucide-react";
import type { Audience } from "@/content/audiences";

/** A two column checklist of what Scout does for this audience. */
export function AudienceChecks({ items }: { items: Audience["checks"]["items"] }) {
  return (
    <ul className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2 text-sm">
          <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
          {item}
        </li>
      ))}
    </ul>
  );
}
