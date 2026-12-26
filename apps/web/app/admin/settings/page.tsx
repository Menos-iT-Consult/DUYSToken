import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminPlatformControls } from "../../../components/admin-platform-controls";
import { AdminRuntimeConfiguration } from "../../../components/admin-runtime-configuration";
import { PageIntro } from "../../../components/page-ui";
import { requireAdminPageUser } from "../../../lib/page-auth";

export const metadata: Metadata = { title: "Platform controls" };

export default async function AdminSettingsPage() {
  const user = await requireAdminPageUser("/admin/settings");
  if (user.role !== "SUPER_ADMIN") redirect("/dashboard");

  return (
    <div className="page-stack">
      <PageIntro
        eyebrow="Restricted operations"
        title="Platform settings"
        description="Manage validated runtime settings, tokenomics proposals, reward and claim budget limits, and inspect whether required Vercel environment variables are present. Secret values are never displayed or stored here."
      />
      <AdminPlatformControls />
      <AdminRuntimeConfiguration />
    </div>
  );
}
