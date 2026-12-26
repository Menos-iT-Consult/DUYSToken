import type { Metadata } from "next";
import { PageIntro } from "../../components/page-ui";
import { ReferralDashboard } from "../../components/referral-dashboard";
import { requirePageUser } from "../../lib/page-auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Referrals" };

export default async function ReferralsPage() {
  await requirePageUser("/referrals");
  const inviteBaseUrl = process.env.APP_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    "https://duystoken.vercel.app";

  return (
    <div className="page-stack">
      <PageIntro eyebrow="Community" title="Your referrals" description="Share your link and manage referral privacy." />
      <ReferralDashboard inviteBaseUrl={inviteBaseUrl.replace(/\/+$/, "")} />
    </div>
  );
}
