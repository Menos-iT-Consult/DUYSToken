import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro, Panel, RewardsDisclosure, SiteIcon } from "../../components/page-ui";
import { getFreshSystemConfigValue, getSystemConfig } from "../../lib/system-config";
import { requirePageUser } from "../../lib/page-auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Claims" };

function status(value: boolean | undefined, enabled: string, disabled: string) {
  if (value === undefined) return "Not available";
  return value ? enabled : disabled;
}

export default async function ClaimPage() {
  await requirePageUser("/claim");
  const [config, claimEnabledValue] = await Promise.all([
    getSystemConfig(),
    getFreshSystemConfigValue("tge_claim_enabled")
  ]);
  const claimSetting = typeof claimEnabledValue === "boolean" ? claimEnabledValue : undefined;
  const claimsEnabled = claimSetting === true;

  return (
    <div className="page-stack">
      <PageIntro eyebrow="Claim center" title="Know where you stand." description="Claim availability and eligibility are evaluated by the server. Review current platform requirements here; personal readiness is shown only in an authenticated account." />
      <div className={`claim-state ${claimsEnabled ? "claim-state-ready" : ""}`}>
        <span className="claim-state-icon"><SiteIcon name={claimsEnabled ? "claims" : "warning"} /></span>
        <div><span className="eyebrow">On-chain claim window</span><h2>{claimsEnabled ? "Claims are enabled by configuration" : claimEnabledValue === false ? "Claims are not currently available" : "Claim status is not available"}</h2><p>{claimsEnabled ? "Enabling claims does not confirm that an individual account is eligible. Sign in to check the server-verified status." : "This companion view will reflect the server setting when it is available. It cannot activate or submit a claim."}</p></div>
      </div>
      <div className="content-grid">
        <Panel title="Current requirements" description="Requirements shown here reflect server-side configuration.">
          <div className="detail-list">
            <div className="detail-row"><span>Claim window</span><strong>{status(claimSetting, "Enabled", "Paused")}</strong></div>
            <div className="detail-row"><span>Identity verification</span><strong>{status(config.require_kyc_for_claim, "Required", "Not required")}</strong></div>
            <div className="detail-row"><span>Verified wallet</span><strong>{status(config.require_wallet_for_claim, "Required", "Not required")}</strong></div>
            <div className="detail-row"><span>Minimum claim amount</span><strong>{config.min_claim_amount_duys === undefined ? "Not available" : `${config.min_claim_amount_duys.toLocaleString()} DUYS`}</strong></div>
          </div>
          <p className="panel-footnote">Requirements can change through system configuration and additional account-level checks.</p>
        </Panel>
        <Panel title="Get claim-ready" description="These steps do not guarantee eligibility or payout.">
          <div className="next-step-list">
            <Link href="/dashboard"><span className="step-icon"><SiteIcon name="dashboard" /></span><span><strong>Connect your account</strong><small>Check your personal server-side status</small></span><b></b></Link>
            <Link href="/kyc"><span className="step-icon"><SiteIcon name="shield" /></span><span><strong>Review identity verification</strong><small>Learn about KYC requirements</small></span><b></b></Link>
          </div>
        </Panel>
      </div>
      <div className="notice-card"><span className="notice-icon"><SiteIcon name="warning" /></span><p><strong>Claim safety.</strong> Never share wallet seed phrases, private keys or signatures with anyone. Claims, if available, are submitted through an official authenticated flow only.</p></div>
      <RewardsDisclosure />
    </div>
  );
}
