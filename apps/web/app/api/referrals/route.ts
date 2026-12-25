import { ReferralVisibility } from "@prisma/client";
import { referralVisibilitySchema } from "@duys/shared";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { jsonError, readJson } from "@/lib/api";

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    const referrals = await prisma.user.findMany({
      where: { referredById: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        displayName: true,
        username: true,
        kycStatus: true,
        profilePhotoKey: true,
        referralVisibility: true,
        totalMined: true,
        createdAt: true
      }
    });
    const owner = await prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { username: true, referralCode: true, referralVisibility: true }
    });
    return Response.json({
      referralCode: owner.username ?? owner.referralCode,
      visibility: owner.referralVisibility,
      referrals: referrals.map((referral) => ({
        id: referral.id,
        displayName: referral.referralVisibility === ReferralVisibility.ANONYMOUS
          ? "Anonymous"
          : referral.username ?? referral.displayName ?? "Anonymous",
        kycStatus: referral.kycStatus,
        profilePhotoUrl: referral.profilePhotoKey ? `/api/profile/photo/${referral.id}` : null,
        totalMined: referral.referralVisibility === ReferralVisibility.ANONYMOUS
          ? undefined
          : referral.totalMined.toFixed(8),
        joinedAt: referral.createdAt
      }))
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser(request);
    const input = referralVisibilitySchema.parse(await readJson(request));
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { referralVisibility: input.visibility },
      select: { referralVisibility: true }
    });
    return Response.json({ visibility: updated.referralVisibility });
  } catch (error) {
    return jsonError(error);
  }
}
