import { useId, type ReactNode } from "react";

/**
 * Settings card: title and description on top, fields in the body, actions
 * in the footer. Named by its title, so each card is a landmark region.
 */
export function SettingsSection({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="overflow-hidden rounded-lg border bg-card">
      <div className="flex flex-col gap-6 p-6">
        <div className="flex flex-col gap-1">
          <h2 id={headingId} className="text-base font-medium">
            {title}
          </h2>
          {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
        </div>
        {children}
      </div>
      {footer ? (
        <div className="flex items-center justify-end gap-2 border-t bg-muted/40 px-6 py-3">{footer}</div>
      ) : null}
    </section>
  );
}
