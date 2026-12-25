import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { jsonError, isFiniteNumber, requiredConfigValue } from "@/lib/api";
import { getSystemConfig } from "@/lib/system-config";
import { getEffectiveRates, isMiningRestartEligible } from "@duys/shared";

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    if (user.role === "SUPER_ADMIN") {
      return Response.json({
        active: false,
        availableToClaim: false,
        status: "INACTIVE",
        balance: "0",
        verifiedBalance: "0",
        totalRewards: "0",
        ratePerHour: "0",
        adBoostTokens: "0",
        epoch: 0,
        epochMultiplier: 1,
        adsWatchedInSession: 0,
        activeMiners: 0,
        sessionClaims: 0,
        taskCompletions: 0,
        adViews: 0,
        sessionStartedAt: null,
        endsAt: null,
        miningEnabled: false
      });
    }
    const config = await getSystemConfig();
    const values = config as unknown as Record<string, unknown>;
    const threshold = requiredConfigValue(values, "halving_threshold_tokens", (value): value is number =>
      isFiniteNumber(value) && value > 0);
    const baseRate = requiredConfigValue(values, "base_mining_rate_per_hour", (value): value is number =>
      isFiniteNumber(value) && value >= 0);
    const halvingMultiplier = requiredConfigValue(values, "halving_multiplier", (value): value is number =>
      isFiniteNumber(value) && value > 0);
    const manualEpoch = requiredConfigValue(values, "manual_halving_epoch_override", (value): value is number | null =>
      value === null || (isFiniteNumber(value) && Number.isInteger(value) && value >= 0));
    const adInitial = requiredConfigValue(values, "ad_boost_initial_tokens", (value): value is number =>
      isFiniteNumber(value) && value >= 0);
    const adFollowHalving = requiredConfigValue(values, "ad_boost_follow_halving", (value): value is boolean =>
      typeof value === "boolean");

    const [account, totals, activeMiners, sessionClaims, taskCompletions, adViews] = await Promise.all([
      prisma.user.findUniqueOrThrow({
        where: { id: user.id },
        select: {
          isMining: true,
          sessionStartedAt: true,
          sessionEndsAt: true,
          adsWatchedInSession: true,
          unverifiedBalance: true,
          verifiedBalance: true,
          totalMined: true
        }
      }),
      prisma.$queryRaw<Array<{ total: string }>>`
        SELECT COALESCE(SUM("totalMined"), 0)::text AS total FROM "User"
      `,
      prisma.user.count({ where: { isMining: true, sessionEndsAt: { gt: new Date() } } }),
      prisma.miningLog.count({ where: { userId: user.id, type: "SESSION_CLAIM" } }),
      prisma.miningTaskCompletion.count({ where: { userId: user.id } }),
      prisma.adVerification.count({ where: { userId: user.id } })
    ]);
    const rates = getEffectiveRates(totals[0]?.total ?? "0", {
      halving_threshold_tokens: threshold,
      halving_multiplier: halvingMultiplier,
      manual_halving_epoch_override: manualEpoch,
      base_mining_rate_per_hour: baseRate,
      ad_boost_initial_tokens: adInitial,
      ad_boost_follow_halving: adFollowHalving
    });
    const now = new Date();
    const active = account.isMining && account.sessionEndsAt !== null && account.sessionEndsAt > now;
    const availableToClaim = account.isMining && account.sessionEndsAt !== null && account.sessionEndsAt <= now;
    const elapsedHours = account.isMining && account.sessionStartedAt
      ? Math.max(0, (now.getTime() - account.sessionStartedAt.getTime()) / (60 * 60 * 1000))
      : 0;
    const restartEligible = account.isMining &&
      isMiningRestartEligible(account.sessionStartedAt, now);

    return Response.json({
      active,
      availableToClaim,
      status: active ? "ACTIVE" : availableToClaim ? "READY_TO_CLAIM" : "INACTIVE",
      balance: account.unverifiedBalance.toFixed(8),
      verifiedBalance: account.verifiedBalance.toFixed(8),
      totalRewards: account.totalMined.toFixed(8),
      ratePerHour: rates.miningRatePerHour.toFixed(8),
      adBoostTokens: rates.adBoostTokens.toFixed(8),
      epoch: rates.epoch,
      epochMultiplier: rates.epochMultiplier,
      adsWatchedInSession: account.adsWatchedInSession,
      activeMiners,
      sessionClaims,
      taskCompletions,
      adViews,
      sessionStartedAt: account.sessionStartedAt?.toISOString() ?? null,
      endsAt: account.sessionEndsAt?.toISOString() ?? null,
      elapsedHours,
      restartEligible
    });
  } catch (error) {
    return jsonError(error);
  }
}
