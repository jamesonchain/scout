import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { siteConfig } from "@/config/site";

type Props = {
  /** Paid plans with white label on: the agency's name replaces Scout's. */
  whiteLabel: boolean;
  /** Free trial: a visible "made with Scout" line. */
  watermark: boolean;
  agencyName: string;
  agencyLogoUrl: string | null;
  generatedAt: Date;
};

/** Who made the report. White label shows only the agency; otherwise Scout is credited. */
export function ReportFooter({ whiteLabel, watermark, agencyName, agencyLogoUrl, generatedAt }: Props) {
  const date = generatedAt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  if (whiteLabel) {
    return (
      <footer className="flex flex-col items-center gap-2 border-t py-8 text-center text-xs text-muted-foreground">
        {agencyLogoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- agency logo from any host
          <img src={agencyLogoUrl} alt={agencyName} className="h-6 w-auto max-w-40 object-contain" />
        ) : (
          <span className="text-sm font-medium text-foreground">{agencyName}</span>
        )}
        <span>Audit prepared on {date}</span>
      </footer>
    );
  }

  return (
    <footer className="flex flex-col items-center gap-3 border-t py-8 text-center text-xs text-muted-foreground">
      <span>
        Prepared by {agencyName} on {date}
      </span>
      <Link
        href="/"
        target="_blank"
        className={
          watermark
            ? "inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            : "inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
        }
      >
        {watermark ? (
          <>
            Made with <Logo size={17} /> <span className="font-normal text-muted-foreground">· free website audits</span>
          </>
        ) : (
          <>
            Audit by <Logo size={13} />
          </>
        )}
      </Link>
    </footer>
  );
}
