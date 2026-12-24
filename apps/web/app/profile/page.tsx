import type { Metadata } from "next";
import { PageIntro, Panel, RewardsDisclosure } from "../../components/page-ui";
import { requirePageUser } from "../../lib/page-auth";
import { prisma } from "../../lib/prisma";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requirePageUser("/profile");
  const profile = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { username: true, displayName: true, email: true, countryCode: true, kycStatus: true, role: true }
  });

  return (
    <div className="page-stack">
      <PageIntro eyebrow="Your account" title={profile.username ?? profile.displayName ?? "DUYS member"} description="Account identity and verification status." />
      <Panel title="Profile" description="Your server-verified account details.">
        <div className="detail-list">
          <div className="detail-row"><span>Username</span><strong>{profile.username ?? "Not set"}</strong></div>
          <div className="detail-row"><span>Display name</span><strong>{profile.displayName ?? "Not set"}</strong></div>
          <div className="detail-row"><span>Email</span><strong>{profile.email}</strong></div>
          <div className="detail-row"><span>Country</span><strong>{profile.countryCode ?? "Not set"}</strong></div>
          <div className="detail-row"><span>KYC status</span><strong>{profile.kycStatus.replaceAll("_", " ")}</strong></div>
        </div>
      </Panel>
      <RewardsDisclosure />
    </div>
  );
}
