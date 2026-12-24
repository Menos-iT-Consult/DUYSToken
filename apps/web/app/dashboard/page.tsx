import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "../../components/page-ui";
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
      select: { displayName: true, email: true, countryCode: true, kycStatus: true }
    })
  ]);

  return (
    <div className="page-stack">
      <PageIntro eyebrow="Your account" title="Rewards dashboard" description="Start sessions, claim completed rewards, and complete platform tasks from one place.">
        <Link className="stats-menu-link" href="/stats" aria-label="Open stats">••••</Link>
      </PageIntro>
      <AccountMiningDashboard
        displayName={account.displayName ?? ""}
        email={account.email}
        countryCode={account.countryCode}
        kycStatus={account.kycStatus}
        sessionDurationHours={config.session_duration_hours}
      />
    </div>
  );
}
