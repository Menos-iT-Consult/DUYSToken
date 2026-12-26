import { getEffectiveRates, isMiningRestartEligible } from "@duys/shared";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, jsonError, readJson, requiredConfigValue, isFiniteNumber } from "@/lib/api";
import { getSystemConfig } from "@/lib/system-config";
import { decimalString, lockRewardLedger, lockUser } from "@/lib/transactions";
import { assertRewardBudgetAvailable } from "@/lib/reward-budget";
import { z } from "zod";
import { randomUUID } from "node:crypto";

const restartClaimSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(128),
  restart: z.boolean().optional()
});

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    if (user.role === "SUPER_ADMIN") {
      throw new ApiError(403, "Super administrators cannot run mining sessions", "admin_mining_disabled");
    }
    const { idempotencyKey, restart } = restartClaimSchema.parse(await readJson(request));
    const config = await getSystemConfig();
    const threshold = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "halving_threshold_tokens",
      (value): value is number => isFiniteNumber(value) && value > 0
    );
    const maintenanceMode = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "maintenance_mode",
      (value): value is boolean => typeof value === "boolean"
    );
    const durationHours = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "session_duration_hours",
      (value): value is number => isFiniteNumber(value) && value > 0
    );
    const baseRate = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "base_mining_rate_per_hour",
      (value): value is number => isFiniteNumber(value) && value >= 0
    );
    const halvingMultiplier = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "halving_multiplier",
      (value): value is number => isFiniteNumber(value) && value > 0
    );
    const manualEpoch = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "manual_halving_epoch_override",
      (value): value is number | null => value === null ||
        (isFiniteNumber(value) && Number.isInteger(value) && value >= 0)
    );
    const adInitial = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "ad_boost_initial_tokens",
      (value): value is number => isFiniteNumber(value) && value >= 0
    );
    const adFollowHalving = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "ad_boost_follow_halving",
      (value): value is boolean => typeof value === "boolean"
    );
    if (maintenanceMode) throw new ApiError(503, "Mining is temporarily unavailable", "maintenance_mode");
    const configValue = {
      halving_threshold_tokens: threshold,
      halving_multiplier: halvingMultiplier,
      manual_halving_epoch_override: manualEpoch,
      base_mining_rate_per_hour: baseRate,
      ad_boost_initial_tokens: adInitial,
      ad_boost_follow_halving: adFollowHalving
    };

    const result = await prisma.$transaction(async (tx) => {
      await lockRewardLedger(tx);
      await lockUser(tx, user.id);
      const replayKey = `mining-claim:${user.id}:${idempotencyKey}`;
      const replay = await tx.miningLog.findUnique({ where: { idempotencyKey: replayKey } });
      if (replay) {
        if (replay.userId !== user.id) throw new ApiError(409, "Idempotency key is unavailable", "idempotency_conflict");
        return { amount: replay.amount, replay: true };
      }
      const current = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
      const sessionId = current.miningSessionId;
      if (!sessionId) {
        throw new ApiError(409, "No active mining session is available to claim", "no_active_session");
      }

      const key = replayKey;
      if (!current.sessionStartedAt || !current.sessionEndsAt) {
        throw new ApiError(409, "Mining session has not ended", "session_not_ended");
      }
      const now = new Date();
      const elapsedHours =
        (now.getTime() - current.sessionStartedAt.getTime()) / (60 * 60 * 1000);
      if (!restart && current.sessionEndsAt > now) {
        throw new ApiError(409, "Mining session has not ended", "session_not_ended");
      }
      if (restart && !isMiningRestartEligible(current.sessionStartedAt, now)) {
        throw new ApiError(409, "Mine will become ready after 12 hours", "restart_not_ready");
      }
      const rewardedDuration = restart
        ? elapsedHours
        : (current.sessionEndsAt.getTime() - current.sessionStartedAt.getTime()) / (60 * 60 * 1000);
      if (!Number.isFinite(rewardedDuration) || rewardedDuration <= 0) {
        throw new ApiError(409, "Mining session duration is invalid", "invalid_session");
      }

      const totals = await tx.$queryRaw<Array<{ total: string }>>`
        SELECT COALESCE(SUM("totalMined"), 0)::text AS total FROM "User"
      `;
      const rates = getEffectiveRates(totals[0]?.total ?? "0", configValue);
      const amount = rates.miningRatePerHour * rewardedDuration;
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new ApiError(503, "Mining reward is unavailable", "reward_unavailable");
      }
      const value = decimalString(amount);
      await assertRewardBudgetAvailable(tx, [value], totals[0]?.total ?? "0");
      const log = await tx.miningLog.create({
        data: {
          userId: user.id,
          type: "SESSION_CLAIM",
          amount: value,
          epochSnapshot: rates.epoch,
          rateSnapshot: decimalString(rates.miningRatePerHour),
          idempotencyKey: key
        }
      });
      await tx.user.update({
        where: { id: user.id },
        data: {
          unverifiedBalance: { increment: value },
          totalMined: { increment: value },
          isMining: restart,
          miningSessionId: restart ? randomUUID() : null,
          miningStartIdempotencyKey: restart ? replayKey : null,
          sessionStartedAt: restart ? now : null,
          sessionEndsAt: restart ? new Date(now.getTime() + durationHours * 60 * 60 * 1000) : null,
          adsWatchedInSession: 0
        }
      });
      return { amount: log.amount, replay: false, restarted: restart };
    }, { isolationLevel: "Serializable" });

    return Response.json({ amount: result.amount, replay: result.replay, restarted: "restarted" in result ? result.restarted : false });
  } catch (error) {
    return jsonError(error);
  }
}
