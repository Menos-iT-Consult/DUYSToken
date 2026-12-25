import type { Metadata } from "next";
import { AccountMiningDashboard } from "../../components/account-mining-dashboard";
import { getSystemConfig } from "../../lib/system-config";
import { requirePageUser } from "../../lib/page-auth";
import { prisma } from "../../lib/prisma";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requirePageUser("/dashboard");
  const [config, account] = await Promise.all([
    getSystemConfig(),
    prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: {
        username: true,
        displayName: true,
        email: true,
        countryCode: true,
        kycStatus: true,
        profilePhotoKey: true
      }
    })
  ]);

  return (
    <div className="page-stack">
      <AccountMiningDashboard
        displayName={account.displayName ?? ""}
        username={account.username ?? ""}
        email={account.email}
        countryCode={account.countryCode}
        kycStatus={account.kycStatus}
        profilePhotoUrl={account.profilePhotoKey ? `/api/profile/photo/${user.id}` : null}
        sessionDurationHours={config.session_duration_hours}
      />
    </div>
  );
}
