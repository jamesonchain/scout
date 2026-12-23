import { RevealGroup, RevealItem } from "@/components/motion/reveal";
import type { Audience } from "@/content/audiences";

/** What the work is like today, before Scout. */
export function AudienceProblems({ problems }: { problems: Audience["problems"] }) {
  return (
    <RevealGroup as="ul" className="grid grid-cols-1 gap-px overflow-hidden rounded-[10px] border bg-border md:grid-cols-3">
      {problems.map((problem) => (
        <li key={problem.title} className="bg-card p-6 sm:p-8">
          <RevealItem className="flex flex-col gap-2">
            <h3 className="font-medium">{problem.title}</h3>
            <p className="text-sm text-muted-foreground text-pretty">{problem.body}</p>
          </RevealItem>
        </li>
      ))}
    </RevealGroup>
  );
}
