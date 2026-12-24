import Link from "next/link";
import { HelpArticle } from "@/components/help/help-article";
import { REPORT_TOP_ISSUES, REPORT_VIEW_DEDUPE_MS } from "@/config/reports";
import { routes } from "@/config/routes";
import { getHelpArticle } from "@/content/help/articles";
import { pageMetadata } from "@/lib/seo/metadata";

const article = getHelpArticle("reports")!;

export const metadata = pageMetadata({
  title: article.title,
  description: article.description,
  path: routes.helpArticle(article.slug),
});

export default function ReportsArticle() {
  const dedupeMinutes = Math.round(REPORT_VIEW_DEDUPE_MS / 60_000);
  return (
    <HelpArticle article={article}>
      <p>
        An audit report is a public page you send to a prospect. It shows their website the way Scout sees it, in
        their own brand colors, and ends with your name and a way to book a call. You can see{" "}
        <Link href={routes.examples}>real sample reports</Link> before you make your own.
      </p>

      <h2 id="whats-in">What is in a report</h2>
      <ul>
        <li>The business&apos;s logo and colors, taken from their site</li>
        <li>A website health score and how each area scored</li>
        <li>The top {REPORT_TOP_ISSUES} issues, each with a plain English fix</li>
        <li>Desktop and phone screenshots of their current site</li>
        <li>A redesign preview of a modern homepage, with a before and after slider</li>
        <li>Your name, photo and booking link</li>
      </ul>

      <h2 id="create">Create a report</h2>
      <ol>
        <li>Open a lead and scan it, if it has not been scanned yet.</li>
        <li>
          Scout creates the report when the scan finishes and you next open the lead. If it could not, choose{" "}
          <strong>Create report</strong> in the <strong>Audit report</strong> panel.
        </li>
        <li>Copy the link, open the report, or download it as a PDF.</li>
      </ol>
      <p>
        The redesign preview takes a little longer than the rest, so the report may appear first and the preview a
        moment later.
      </p>
      <p>
        Creating and sharing reports is free once a lead is unlocked. Every outreach template already includes the
        report link.
      </p>

      <h2 id="views">See when it is opened</h2>
      <p>
        The panel shows how many times the report was viewed and when it was last opened. Scout emails you the first
        time a prospect opens it, so you can follow up while it is fresh.
      </p>
      <p>
        Your own views, your teammates&apos; views and known bots are not counted, and repeat views from the same
        browser within {dedupeMinutes} minutes count once.
      </p>

      <h2 id="rescans">After a rescan</h2>
      <p>
        A report shows the scan it was made from. If you scan the lead again, the panel offers{" "}
        <strong>Create updated report</strong> so you can share the new results.
      </p>

      <h2 id="branding">Put your name on it</h2>
      <p>
        In <strong>Settings, Branding</strong>, set the name shown to prospects, a photo and your booking link. They
        appear in the call to action at the end of every report.
      </p>
      <p>
        On Pro and Agency you can also turn on white label: add your agency logo and color, and choose{" "}
        <strong>Remove Scout branding</strong>. Reports and proposals then show your brand and the Scout link is
        removed. Reports made on the free trial carry a small Scout watermark.
      </p>
    </HelpArticle>
  );
}
