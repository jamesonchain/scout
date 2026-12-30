import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { MockupEditor } from "@/components/mockups/mockup-editor";
import { PageTrail } from "@/components/navigation/page-trail";
import { routes } from "@/config/routes";
import { getMockupEditor } from "@/server/mockups/editor";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Mockup" };

export default async function LeadMockupPage({ params }: PageProps<"/leads/[id]/mockup">) {
  const { id } = await params;
  const { user, workspace } = await requireWorkspace();
  const data = await getMockupEditor(workspace, user, id);
  if (!data) notFound();
  const example = data.mockup.kind === "example";

  return (
    <Container size="xl" className="flex flex-col gap-8 py-8">
      <div className="flex flex-col gap-4">
        <PageTrail
          back={{ href: routes.lead(data.lead.id), label: data.lead.name }}
          crumbs={[
            { label: "Leads", href: routes.leads },
            { label: data.lead.name, href: routes.lead(data.lead.id) },
            { label: "Mockup" },
          ]}
        />
        <PageHeader
          title={example ? `Example design for ${data.lead.name}` : `Mockup for ${data.lead.name}`}
          description={
            example
              ? "A one page homepage from the business's listing: its name, category, city, hours, rating and photo. Everything else is a placeholder they fill in. Tweak it, then share it as a link or a PDF."
              : "The homepage from the lead's redesign preview. Tweak it, then share it as a link or a PDF."
          }
        />
      </div>
      <MockupEditor data={data} />
    </Container>
  );
}
