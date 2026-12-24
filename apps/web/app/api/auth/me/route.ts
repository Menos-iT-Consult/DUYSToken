import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { jsonError } from "@/lib/api";

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    const profile = await prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { id: true, email: true, username: true, displayName: true, countryCode: true, kycStatus: true, profilePhotoKey: true, walletAddress: true, walletVerifiedAt: true, walletNetwork: true, walletSubmittedAt: true }
    });
    return Response.json({ user: profile });
  } catch (error) {
    return jsonError(error);
  }
}
