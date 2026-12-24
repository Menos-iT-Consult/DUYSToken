import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageIntro, Panel } from "../../components/page-ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin console" };

const adminSections = [
  { icon: "⚙", title: "Platform settings", description: "Manage runtime configuration and platform gates; inspect Vercel variable presence without exposing secrets.", href: "/admin/settings", actionLabel: "Manage platform settings ↗" },
  { icon: "◎", title: "KYC review queue", description: "Review identity verification submissions and decisions.", href: "/admin/kyc", actionLabel: "Open review queue ↗" },
  { icon: "≋", title: "Mining tasks", description: "Create social tasks and configure their DUYS rewards.", href: "/admin/tasks", actionLabel: "Manage tasks ↗" },
  { icon: "◷", title: "Claims and activity", description: "Monitor claim processing and account activity." },
  { icon: "⌁", title: "Audit history", description: "Inspect administrator actions and configuration changes." }
];

export default function AdminPage() {
  return (
    <div className="page-stack">
      <PageIntro eyebrow="Operations" title="Admin console" description="A central workspace for authorized platform operators. Administrative data and actions require a verified administrator session." />
      <div className="admin-access">
        <span className="admin-lock">⌑</span>
        <div><span className="eyebrow">Restricted workspace</span><h2>Administrator access required</h2><p>No administrative records or controls are loaded in this unauthenticated view. Sign in through the configured admin authentication flow to continue.</p>
          <div className="admin-actions"><Link className="button button-primary" href="/dashboard">Return to account <span aria-hidden="true">↗</span></Link><span className="muted-text">Admin authentication is managed by the platform.</span></div>
        </div>
      </div>
      <Panel title="Operations areas" description="Available tools depend on your assigned administrator role.">
        <div className="admin-grid">
          {adminSections.map((section) => (
            <div className="admin-tile" key={section.title}>
              <span className="feature-icon icon-purple">{section.icon}</span>
              <h3>{section.title}</h3>
              <p>{section.description}</p>
              {"href" in section && section.href && <Link className="text-link" href={section.href}>{section.actionLabel}</Link>}
              <span className="restricted-label">Authorized access only</span>
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="No operator session" description="Administrative controls are intentionally unavailable until the server confirms the operator identity.">
        <EmptyState icon="⌑" title="Sign in to load the console" description="This page does not display private user records, configuration controls or review queues without administrator authorization." />
      </Panel>
    </div>
  );
}
