import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageIntro, Panel, EmptyState } from "../../../components/page-ui";
import { requireAdminPageUser } from "../../../lib/page-auth";
import { prisma } from "../../../lib/prisma";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Audit history" };

export default async function AdminAuditPage() {
  const user = await requireAdminPageUser("/admin/audit");
  if (user.role !== "OPS_MODERATOR" && user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const items = await prisma.adminAuditLog.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 100,
    include: { admin: { select: { email: true, displayName: true } } }
  });

  return (
    <div className="page-stack">
      <PageIntro eyebrow="Restricted operations" title="Audit history" description="Review administrator actions recorded by the platform." />
      <Panel title="Recent administrative actions" description={`${items.length} most recent records`}>
        {items.length === 0 ? (
          <EmptyState icon="audit" title="No audit events" description="Administrator actions will appear here after they are performed." />
        ) : (
          <div className="detail-list">
            {items.map((item) => (
              <div className="detail-row" key={item.id}>
                <div>
                  <strong>{item.key.replaceAll("_", " ")}</strong>
                  <small>{item.admin.displayName || item.admin.email} · {item.ipAddress}</small>
                </div>
                <small>{item.createdAt.toLocaleString()}</small>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
