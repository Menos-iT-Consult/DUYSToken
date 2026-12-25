import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageIntro, Panel, SiteIcon } from "../../components/page-ui";
import { requireAdminPageUser } from "../../lib/page-auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin console" };

export default async function AdminPage() {
  const user = await requireAdminPageUser("/admin");
  if (user.role !== "SUPER_ADMIN" && user.role !== "OPS_MODERATOR") redirect("/dashboard");

  const adminSections = [
    ...(user.role === "SUPER_ADMIN" ? [{ icon: "settings" as const, title: "Platform settings", description: "Manage runtime configuration and platform gates.", href: "/admin/settings", actionLabel: "Manage platform settings" }] : []),
    { icon: "shield" as const, title: "KYC review queue", description: "Review identity verification submissions and decisions.", href: "/admin/kyc", actionLabel: "Open review queue" },
    ...(user.role === "SUPER_ADMIN" ? [{ icon: "tasks" as const, title: "Mining tasks", description: "Create social tasks and configure their DUYS rewards.", href: "/admin/tasks", actionLabel: "Manage tasks" }] : []),
    { icon: "claims" as const, title: "Claims and activity", description: "Monitor claim records and account claim status.", href: "/admin/claims", actionLabel: "Open claims monitor" },
    { icon: "audit" as const, title: "Audit history", description: "Inspect administrator actions and configuration changes.", href: "/admin/audit", actionLabel: "Open audit history" }
  ];

  return (
    <div className="page-stack">
      <PageIntro eyebrow="Operations" title="Admin console" description={`Authorized ${user.role === "SUPER_ADMIN" ? "super administrator" : "operations moderator"} workspace.`} />
      <Panel title="Operations areas" description="Available tools depend on your assigned administrator role.">
        <div className="admin-grid">
          {adminSections.map((section) => (
            <div className="admin-tile" key={section.title}>
              <span className="feature-icon icon-purple"><SiteIcon name={section.icon} /></span>
              <h3>{section.title}</h3>
              <p>{section.description}</p>
              <Link className="text-link" href={section.href}>{section.actionLabel}</Link>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
