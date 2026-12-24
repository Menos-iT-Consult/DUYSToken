import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { jsonError } from "@/lib/api";

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    const account = await prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: {
        isMining: true,
        sessionStartedAt: true,
        sessionEndsAt: true,
        unverifiedBalance: true,
        verifiedBalance: true,
        totalMined: true
      }
    });
    const now = new Date();
    const active = account.isMining && account.sessionEndsAt !== null && account.sessionEndsAt > now;
    const availableToClaim = account.isMining && account.sessionEndsAt !== null && account.sessionEndsAt <= now;

    return Response.json({
      active,
      availableToClaim,
      status: active ? "ACTIVE" : availableToClaim ? "READY_TO_CLAIM" : "INACTIVE",
      balance: account.unverifiedBalance.toFixed(8),
      verifiedBalance: account.verifiedBalance.toFixed(8),
      totalRewards: account.totalMined.toFixed(8),
      sessionStartedAt: account.sessionStartedAt?.toISOString() ?? null,
      endsAt: account.sessionEndsAt?.toISOString() ?? null
    });
  } catch (error) {
    return jsonError(error);
  }
}
