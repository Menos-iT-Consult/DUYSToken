import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageIntro, Panel, RewardsDisclosure } from "../../components/page-ui";
import { MiningTaskBoard } from "../../components/mining-task-board";
import { getSystemConfig } from "../../lib/system-config";
import { requirePageUser } from "../../lib/page-auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard" };

function setting(value: number | undefined, unit: string) {
  return value === undefined ? "Not available" : `${value.toLocaleString()} ${unit}`;
}

export default async function DashboardPage() {
  await requirePageUser("/dashboard");
  const config = await getSystemConfig();

  return (
    <div className="page-stack">
      <PageIntro eyebrow="Your account" title="Rewards dashboard" description="A clear view of your account journey and server-tracked rewards. Sign in through the official app to access personal information.">
        <span className="account-state"><span className="status-indicator" /> Account not connected</span>
      </PageIntro>
      <div className="metric-grid">
        <div className="metric-card"><span>Tracked balance</span><strong>—</strong><small>Connect an account to see your balance</small></div>
        <div className="metric-card"><span>Verified balance</span><strong>—</strong><small>Available after account verification</small></div>
        <div className="metric-card"><span>Reward session</span><strong>Not connected</strong><small>Session status is verified by the server</small></div>
      </div>
      <div className="content-grid content-grid-wide">
        <Panel title="Session information" description="Sessions and reward calculations are controlled server-side.">
          <div className="detail-list">
            <div className="detail-row"><span>Configured session duration</span><strong>{setting(config.session_duration_hours, "hours")}</strong></div>
            <div className="detail-row"><span>Rewarded ads</span><strong>{config.ads_enabled === undefined ? "Status unavailable" : config.ads_enabled ? "Enabled" : "Paused"}</strong></div>
            <div className="detail-row"><span>Account activity</span><strong>Sign in to view</strong></div>
          </div>
          <p className="panel-footnote">The session setting is informational only; eligibility and recorded rewards are determined by current server rules.</p>
        </Panel>
        <Panel title="Next steps" description="Continue with your account setup.">
          <div className="next-step-list">
            <Link href="/kyc"><span className="step-icon">◎</span><span><strong>Review verification</strong><small>Learn about the KYC process</small></span><b>↗</b></Link>
            <Link href="/claim"><span className="step-icon">↗</span><span><strong>Check claim readiness</strong><small>See the server-controlled claim status</small></span><b>↗</b></Link>
            <Link href="/referrals"><span className="step-icon">＋</span><span><strong>Invite your community</strong><small>Explore referral information</small></span><b>↗</b></Link>
          </div>
        </Panel>
      </div>
      <Panel title="Community mining tasks" description="Complete administrator-published tasks to earn additional unverified DUYS rewards.">
        <MiningTaskBoard />
      </Panel>
      <Panel title="Recent account activity" description="Verified events will appear here after you connect an account.">
        <EmptyState icon="◷" title="Nothing to show yet" description="Activity is not available until an account is connected." />
      </Panel>
      <RewardsDisclosure />
    </div>
  );
}
