import { cn } from "@/lib/utils";

type Props = {
  id: string;
  eyebrow?: string;
  title: string;
  description?: React.ReactNode;
  align?: "left" | "center";
  /** Heading level: h1 for a page hero, h2 for sections. */
  as?: "h1" | "h2";
  className?: string;
};

/** Eyebrow, headline and one line of context, used to open every marketing section. */
export function SectionHeading({ id, eyebrow, title, description, align = "left", as: Tag = "h2", className }: Props) {
  return (
    <div className={cn("flex max-w-2xl flex-col gap-3", align === "center" && "mx-auto items-center text-center", className)}>
      {eyebrow ? <p className="text-sm font-medium text-brand-text">{eyebrow}</p> : null}
      <Tag
        id={id}
        className={cn(
          "font-semibold tracking-tight text-balance",
          Tag === "h1" ? "text-4xl sm:text-5xl" : "text-3xl sm:text-4xl",
        )}
      >
        {title}
      </Tag>
      {description ? <p className="text-lg text-muted-foreground text-pretty">{description}</p> : null}
    </div>
  );
}
