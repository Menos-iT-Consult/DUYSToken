import type { Metadata } from "next";
import { KycApplication } from "../../components/kyc-application";
import { PageIntro, SiteIcon } from "../../components/page-ui";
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
      <PageIntro eyebrow="Account verification" title="Verify your identity" description="Submit your documents privately. A human reviewer makes the final decision." />
      <KycApplication
        enabled={kycEnabled === true}
        retentionDays={config.kyc_retention_days}
      />
      <div className="notice-card"><span className="notice-icon"><SiteIcon name="info" /></span><p><strong>Privacy and review.</strong> Evidence is stored in a private bucket, available only to authorized reviewers and the app's screening process, and deleted {config.kyc_retention_days === undefined ? "according to configured retention" : `${config.kyc_retention_days} days`} after a final decision. If you decline biometric screening, your application can still receive manual review. KYC status may affect claim eligibility.</p></div>
    </div>
  );
}
