import type { Metadata } from "next";
import { AdminPlatformControls } from "../../../components/admin-platform-controls";
import { PageIntro } from "../../../components/page-ui";

export const metadata: Metadata = { title: "Platform controls" };

export default function AdminSettingsPage() {
  return (
    <div className="page-stack">
      <PageIntro
        eyebrow="Restricted operations"
        title="Platform controls"
        description="Only a super administrator can open or close new on-chain claims and KYC applications."
      />
      <AdminPlatformControls />
    </div>
  );
}
