import { getEffectiveRates, adWebhookSchema } from "@duys/shared";
import { prisma } from "@/lib/prisma";
import { ApiError, jsonError, readJson, requiredConfigValue, isFiniteNumber } from "@/lib/api";
import { getSystemConfig } from "@/lib/system-config";
import { decimalString, lockRewardLedger, lockUser } from "@/lib/transactions";
import { verifyWebhookSignature } from "@/lib/webhook";
import { assertRewardBudgetAvailable } from "@/lib/reward-budget";

export async function POST(request: Request) {
  try {
    const input = adWebhookSchema.parse(await readJson(request));
    verifyWebhookSignature(
      process.env.AD_PROVIDER_WEBHOOK_SECRET,
      JSON.stringify([input.provider, input.providerTxId, input.sessionId]),
      input.signature
    );
    const config = await getSystemConfig();
    const values = config as unknown as Record<string, unknown>;
    const enabled = requiredConfigValue(values, "ads_enabled", (value): value is boolean => typeof value === "boolean");
    const maintenanceMode = requiredConfigValue(values, "maintenance_mode", (value): value is boolean =>
      typeof value === "boolean");
    const maxAds = requiredConfigValue(values, "max_rewarded_ads_per_session", (value): value is number =>
      isFiniteNumber(value) && Number.isInteger(value) && value >= 0);
    const cooldown = requiredConfigValue(values, "ad_cooldown_seconds", (value): value is number =>
      isFiniteNumber(value) && Number.isInteger(value) && value >= 0);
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
    if (maintenanceMode) throw new ApiError(503, "Rewarded ads are temporarily unavailable", "maintenance_mode");
    if (!enabled) throw new ApiError(503, "Rewarded ads are currently disabled", "ads_disabled");

    const result = await prisma.$transaction(async (tx) => {
      await lockRewardLedger(tx);
      const duplicate = await tx.adVerification.findUnique({
        where: { providerTxId: input.providerTxId }
      });
      if (duplicate) return { verification: duplicate, replay: true };

      const users = await tx.user.findMany({
        where: { miningSessionId: input.sessionId },
        select: { id: true },
        take: 1
      });
      const ownerId = users[0]?.id;
      if (!ownerId) throw new ApiError(404, "Mining session was not found", "session_not_found");
      await lockUser(tx, ownerId);
      const current = await tx.user.findUniqueOrThrow({ where: { id: ownerId } });
      if (!current.isMining || current.miningSessionId !== input.sessionId || !current.sessionEndsAt ||
          current.sessionEndsAt <= new Date()) {
        throw new ApiError(409, "Mining session is not active", "session_inactive");
      }
      if (current.adsWatchedInSession >= maxAds) {
        throw new ApiError(429, "Rewarded ad limit reached for this session", "ad_limit_reached");
      }
      const lastVerification = await tx.adVerification.findFirst({
        where: { userId: ownerId, sessionId: input.sessionId },
        orderBy: { verifiedAt: "desc" }
      });
      if (lastVerification && Date.now() - lastVerification.verifiedAt.getTime() < cooldown * 1000) {
        throw new ApiError(429, "Rewarded ad cooldown has not elapsed", "ad_cooldown");
      }

      const totals = await tx.$queryRaw<Array<{ total: string }>>`
        SELECT COALESCE(SUM("totalMined"), 0)::text AS total FROM "User"
      `;
      const rates = getEffectiveRates(totals[0]?.total ?? "0", {
        halving_threshold_tokens: threshold,
        halving_multiplier: halvingMultiplier,
        manual_halving_epoch_override: manualEpoch,
        base_mining_rate_per_hour: baseRate,
        ad_boost_initial_tokens: adInitial,
        ad_boost_follow_halving: adFollowHalving
      });
      const amount = decimalString(rates.adBoostTokens);
      await assertRewardBudgetAvailable(tx, [amount], totals[0]?.total ?? "0");
      const verification = await tx.adVerification.create({
        data: {
          userId: ownerId,
          sessionId: input.sessionId,
          provider: input.provider,
          providerTxId: input.providerTxId,
          rewardAmount: amount
        }
      });
      await tx.miningLog.create({
        data: {
          userId: ownerId,
          type: "AD_BOOST",
          amount,
          epochSnapshot: rates.epoch,
          rateSnapshot: amount,
          idempotencyKey: `ad-reward:${input.providerTxId}`
        }
      });
      await tx.user.update({
        where: { id: ownerId },
        data: {
          unverifiedBalance: { increment: amount },
          totalMined: { increment: amount },
          adsWatchedInSession: { increment: 1 }
        }
      });
      return { verification, replay: false };
    }, { isolationLevel: "Serializable" });

    return Response.json({ verification: result.verification, replay: result.replay });
  } catch (error) {
    return jsonError(error);
  }
}
