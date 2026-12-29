import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { PageTrail } from "@/components/navigation/page-trail";
import { QuoteBuilder } from "@/components/quotes/quote-builder";
import { routes } from "@/config/routes";
import { getQuoteContext } from "@/server/quotes/context";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Quote" };

export default async function LeadQuotePage({ params }: PageProps<"/leads/[id]/quote">) {
  const { id } = await params;
  const { user, workspace } = await requireWorkspace();
  const context = await getQuoteContext(workspace, user.id, id);
  if (!context) notFound();

  return (
    <Container size="lg" className="flex flex-col gap-8 py-8">
      <div className="flex flex-col gap-4">
        <PageTrail
          back={{ href: routes.lead(context.lead.id), label: context.lead.name }}
          crumbs={[
            { label: "Leads", href: routes.leads },
            { label: context.lead.name, href: routes.lead(context.lead.id) },
            { label: "Quote" },
          ]}
        />
        <PageHeader
          title={`Quote for ${context.lead.name}`}
          description="Line items from the lead's audit and business type, priced at your hourly rate. Change anything, then turn it into a proposal."
        />
      </div>
      <QuoteBuilder context={context} />
    </Container>
  );
}
