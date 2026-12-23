import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro, Panel, RewardsDisclosure } from "../../components/page-ui";
import { getSystemConfig } from "../../lib/system-config";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Identity verification" };

export default async function KycPage() {
  const config = await getSystemConfig();

  return (
    <div className="page-stack">
      <PageIntro eyebrow="Account verification" title="Your identity, handled carefully." description="Identity verification helps protect accounts and may be required before a claim. Your personal KYC status is only available after signing in through an authenticated account." />
      <div className="content-grid">
        <Panel title="Verification status" description="Personal verification status is not shown in this public companion view.">
          <div className="large-status"><span className="status-ring">◎</span><div><span className="status-label">Account status</span><strong>Sign in to check</strong><p>We do not infer or display an individual’s identity status here.</p></div></div>
          <div className="detail-list">
            <div className="detail-row"><span>KYC required for claims</span><strong>{config.require_kyc_for_claim === undefined ? "Not available" : config.require_kyc_for_claim ? "Yes" : "No"}</strong></div>
          </div>
          <Link className="button button-primary panel-button" href="/claim">Review claim requirements <span aria-hidden="true">↗</span></Link>
        </Panel>
        <Panel title="What to expect" description="The exact provider flow is presented after you sign in.">
          <div className="process-list">
            <div className="process-row"><span className="process-marker">A</span><div><strong>Start from your account</strong><p>Use an authenticated account to launch the approved verification flow.</p></div></div>
            <div className="process-row"><span className="process-marker">B</span><div><strong>Complete provider checks</strong><p>Follow the verification provider’s prompts. Never send identity documents to an unofficial contact.</p></div></div>
            <div className="process-row"><span className="process-marker">C</span><div><strong>Check your account status</strong><p>Review the server-confirmed result from your account when processing is complete.</p></div></div>
          </div>
        </Panel>
      </div>
      <div className="notice-card"><span className="notice-icon">✳</span><p><strong>Protect your information.</strong> The companion site does not collect identity documents. Only submit information through the verified provider flow opened from your authenticated account.</p></div>
      <RewardsDisclosure />
    </div>
  );
}
