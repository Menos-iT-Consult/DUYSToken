import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro, Panel, RewardsDisclosure } from "../../components/page-ui";
import { ReferralDashboard } from "../../components/referral-dashboard";
import { getSystemConfig } from "../../lib/system-config";
import { requirePageUser } from "../../lib/page-auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Referrals" };

function amount(value: number | undefined) {
  return value === undefined ? "Not available" : `${value.toLocaleString()} DUYS`;
}

function percentage(value: number | undefined) {
  return value === undefined ? "Not available" : `${(value * 100).toLocaleString()}%`;
}

export default async function ReferralsPage() {
  await requirePageUser("/referrals");
  const config = await getSystemConfig();
  const inviteBaseUrl = process.env.APP_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    "https://duystoken.vercel.app";

  return (
    <div className="page-stack">
      <PageIntro eyebrow="Grow the community" title="Good things travel together." description="Invite people through your account’s referral tools and follow the server-verified activity associated with your referrals." />
      <div className="referral-hero">
        <div><span className="eyebrow">Your invite link</span><h2>Make it a shared journey.</h2><p>Share a private referral link that preloads the sign-up form. Keep invites genuine and follow the platform terms.</p><a className="button button-primary" href="#referral-tools">Open referral tools <span aria-hidden="true">↗</span></a></div>
        <div className="referral-art" aria-hidden="true"><span>+</span><i /><b /><em /></div>
      </div>
      <div id="referral-tools">
        <ReferralDashboard inviteBaseUrl={inviteBaseUrl.replace(/\/+$/, "")} />
      </div>
      <div className="content-grid">
        <Panel title="Referral program settings" description="Program values are read from server-side system configuration.">
          <div className="detail-list">
            <div className="detail-row"><span>Referrer reward rate</span><strong>{percentage(config.referrer_bonus_rate)}</strong></div>
            <div className="detail-row"><span>New member reward</span><strong>{amount(config.referee_signup_bonus)}</strong></div>
            <div className="detail-row"><span>Referral boost ceiling</span><strong>{config.max_referral_boost_multiplier === undefined ? "Not available" : `${config.max_referral_boost_multiplier.toLocaleString()}×`}</strong></div>
            <div className="detail-row"><span>Reward visibility default</span><strong>{config.referral_visibility_default === undefined ? "Not available" : config.referral_visibility_default === "ANONYMOUS" ? "Anonymous" : "Public handle"}</strong></div>
          </div>
          <p className="panel-footnote">These settings do not guarantee an individual reward. Eligibility, attribution and award amounts are determined by server-side rules.</p>
        </Panel>
        <Panel title="Your referral activity" description="Personal referrals are not shown in this public companion view.">
          <div className="referral-count"><strong>—</strong><span>Connect your account to view verified activity.</span></div>
          <Link className="text-link" href="/dashboard">Go to dashboard <span aria-hidden="true">↗</span></Link>
        </Panel>
      </div>
      <div className="notice-card"><span className="notice-icon">i</span><p><strong>Transparent rewards.</strong> Referral rewards, where eligible, are recorded and verified by the server. Rewards can be adjusted by current platform configuration and terms.</p></div>
      <RewardsDisclosure />
    </div>
  );
}
