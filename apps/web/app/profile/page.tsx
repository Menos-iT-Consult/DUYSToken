import type { Metadata } from "next";
import { requirePageUser } from "../../lib/page-auth";
import { prisma } from "../../lib/prisma";
import { ProfileManager } from "../../components/profile-manager";
import { getFreshSystemConfigValue } from "../../lib/system-config";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requirePageUser("/profile");
  const profile = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { id: true, username: true, displayName: true, email: true, countryCode: true, kycStatus: true, role: true, profilePhotoKey: true, walletAddress: true, walletVerifiedAt: true, walletNetwork: true, walletSubmittedAt: true }
  });
  const walletEnabled = await getFreshSystemConfigValue("wallet_submission_enabled");

  return (
    <ProfileManager
      initialProfile={{
        ...profile,
        walletVerifiedAt: profile.walletVerifiedAt?.toISOString() ?? null,
        walletNetwork: profile.walletNetwork,
        walletSubmittedAt: profile.walletSubmittedAt?.toISOString() ?? null
      }}
      walletSubmissionEnabled={walletEnabled === true}
    />
  );
}
