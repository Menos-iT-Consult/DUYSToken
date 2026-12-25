import type { Metadata } from "next";
import Link from "next/link";
import { KycApplication } from "../../components/kyc-application";
import { PageIntro, RewardsDisclosure, SiteIcon } from "../../components/page-ui";
import { getFreshSystemConfigValue, getSystemConfig } from "../../lib/system-config";
import { requirePageUser } from "../../lib/page-auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Identity verification" };

export default async function KycPage() {
  await requirePageUser("/kyc");
  const [config, kycEnabled] = await Promise.all([
    getSystemConfig(),
    getFreshSystemConfigValue("kyc_enabled")
  ]);

  return (
    <div className="page-stack">
      <PageIntro eyebrow="Account verification" title="Your identity, handled carefully." description="Submit your photo ID and selfie through a private, authenticated flow. Automated screening can flag image quality or possible duplicate faces; a human reviewer makes every final decision." />
      <KycApplication
        enabled={kycEnabled === true}
        retentionDays={config.kyc_retention_days}
      />
      <div className="notice-card"><span className="notice-icon"><SiteIcon name="info" /></span><p><strong>Privacy and review.</strong> Evidence is stored in a private bucket, available only to authorized reviewers and the app's screening process, and deleted {config.kyc_retention_days === undefined ? "according to configured retention" : `${config.kyc_retention_days} days`} after a final decision. If you decline biometric screening, your application can still receive manual review. KYC status may affect claim eligibility.</p></div>
      <p className="panel-footnote">KYC required for claims: {config.require_kyc_for_claim === undefined ? "Status unavailable" : config.require_kyc_for_claim ? "Yes" : "No"} · <Link href="/claim">Review claim requirements</Link></p>
      <RewardsDisclosure />
    </div>
  );
}
