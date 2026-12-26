import { calculateCurrentEpoch, ISO_COUNTRIES } from "@duys/shared";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, jsonError, readJson, requiredConfigValue } from "@/lib/api";
import { lockRewardLedger, lockUser, decimalString } from "@/lib/transactions";
import { getSystemConfig } from "@/lib/system-config";
import { rewardBalanceUpdateForKyc } from "@/lib/reward-balance";
import { assertRewardBudgetAvailable } from "@/lib/reward-budget";
import { onboardingSchema } from "@duys/shared";

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    const input = onboardingSchema.parse(await readJson(request));
    const username = input.username.toUpperCase();
    if (await prisma.user.findFirst({
      where: {
        id: { not: user.id },
        OR: [{ username }, { referralCode: username }]
      },
      select: { id: true }
    })) {
      throw new ApiError(409, "That username is already in use", "username_in_use");
    }
    if (!ISO_COUNTRIES.some((country) => country.code === input.countryCode)) {
      throw new ApiError(400, "Country is not supported", "unsupported_country");
    }

    const config = await getSystemConfig();
    const countryPolicy = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "country_lock_policy",
      (value): value is string =>
        value === "LOCK_AFTER_ONBOARDING" || value === "LOCK_AFTER_KYC" || value === "ADMIN_ONLY"
    );
    const signupBonus = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "referee_signup_bonus",
      (value): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0
    );
    const referrerRate = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "referrer_bonus_rate",
      (value): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0
    );
    const halvingThreshold = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "halving_threshold_tokens",
      (value): value is number => typeof value === "number" && Number.isFinite(value) && value > 0
    );
    const manualEpoch = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "manual_halving_epoch_override",
      (value): value is number | null =>
        value === null || (typeof value === "number" && Number.isInteger(value) && value >= 0)
    );

    const result = await prisma.$transaction(async (tx) => {
      await lockRewardLedger(tx);
      await lockUser(tx, user.id);
      const current = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
      if (current.countryCode) {
        throw new ApiError(409, "Onboarding has already been completed", "already_onboarded");
      }

      let referrer = null;
      if (input.referralCode) {
        referrer = await tx.user.findUnique({ where: { referralCode: input.referralCode } });
        if (!referrer || referrer.id === current.id) {
          throw new ApiError(400, "Referral code is invalid", "invalid_referral_code");
        }
        await lockUser(tx, referrer.id);
      }

      const updated = await tx.user.update({
        where: { id: current.id },
        data: {
          displayName: input.displayName,
          username,
          referralCode: username,
          countryCode: input.countryCode,
          countryLockedAt: countryPolicy === "LOCK_AFTER_ONBOARDING" ? new Date() : null,
          referralVisibility: config.referral_visibility_default === "ANONYMOUS" ? "ANONYMOUS" : "SHOW_MINED",
          referredById: referrer?.id
        },
        select: { id: true, displayName: true, countryCode: true, referralCode: true }
      });

      if (referrer && signupBonus > 0) {
        const totals = await tx.$queryRaw<Array<{ total: string }>>`
          SELECT COALESCE(SUM("totalMined"), 0)::text AS total FROM "User"
        `;
        const epoch = calculateCurrentEpoch(totals[0]?.total ?? "0", halvingThreshold, manualEpoch);
        const signupAmount = decimalString(signupBonus);
        const referrerBonus = decimalString(signupBonus * referrerRate);
        const rewards = referrerBonus === "0.00000000"
          ? [signupAmount]
          : [signupAmount, referrerBonus];
        await assertRewardBudgetAvailable(tx, rewards, totals[0]?.total ?? "0");
        await tx.user.update({
          where: { id: current.id },
          data: {
            ...rewardBalanceUpdateForKyc(current.kycStatus, signupAmount),
            totalMined: { increment: signupAmount }
          }
        });
        await tx.miningLog.create({
          data: {
            userId: current.id,
            type: "REFERRAL_BONUS",
            amount: signupAmount,
            epochSnapshot: epoch,
            rateSnapshot: signupAmount,
            idempotencyKey: `referee-signup:${current.id}`
          }
        });

        if (referrerBonus !== "0.00000000") {
          await tx.user.update({
            where: { id: referrer.id },
            data: {
              ...rewardBalanceUpdateForKyc(referrer.kycStatus, referrerBonus),
              totalMined: { increment: referrerBonus }
            }
          });
          await tx.miningLog.create({
            data: {
              userId: referrer.id,
              type: "REFERRAL_BONUS",
              amount: referrerBonus,
              epochSnapshot: epoch,
              rateSnapshot: referrerBonus,
              idempotencyKey: `referrer-signup:${current.id}`
            }
          });
        }
      }
      return updated;
    }, { isolationLevel: "Serializable" });

    return Response.json({ user: result }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
