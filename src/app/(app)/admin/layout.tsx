import { AdminNav } from "@/components/admin/admin-nav";
import { Container } from "@/components/layout/container";
import { SectionTrail } from "@/components/navigation/section-trail";
import { routes } from "@/config/routes";
import { requireAdmin } from "@/server/admin/guard";

/** Admin area: profit records, costs and the funnel. Visible only to ADMIN_EMAILS; everyone else gets a 404. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <Container className="flex flex-col gap-8 py-8">
      <div className="flex flex-col gap-6">
        <SectionTrail section={{ href: routes.admin, label: "Admin" }} />
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight">Admin</h1>
          <p className="text-sm text-muted-foreground">Profit records for Scout. Only people on the admin list see this.</p>
        </div>
        <AdminNav />
      </div>
      {children}
    </Container>
  );
}
