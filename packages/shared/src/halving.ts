import type { SystemConfig } from "./config";

export type EffectiveRateConfig = Pick<
  SystemConfig,
  | "halving_threshold_tokens"
  | "halving_multiplier"
  | "manual_halving_epoch_override"
  | "base_mining_rate_per_hour"
  | "ad_boost_initial_tokens"
  | "ad_boost_follow_halving"
>;

export function calculateCurrentEpoch(
  globalTotalMined: number | string,
  halvingThresholdTokens: number | string,
  manualOverride: number | null = null
): number {
  if (manualOverride !== null) {
    return Math.max(0, Math.floor(manualOverride));
  }

  const total = Number(globalTotalMined);
  const threshold = Number(halvingThresholdTokens);

  if (!Number.isFinite(total) || !Number.isFinite(threshold) || threshold <= 0) {
    throw new RangeError("Global total and halving threshold must be finite positive values");
  }

  return Math.max(0, Math.floor(total / threshold));
}

export function getEffectiveRates(
  globalTotalMined: number | string,
  config: EffectiveRateConfig
) {
  const epoch = calculateCurrentEpoch(
    globalTotalMined,
    config.halving_threshold_tokens,
    config.manual_halving_epoch_override
  );
  const epochMultiplier = Math.pow(config.halving_multiplier, epoch);

  return {
    epoch,
    epochMultiplier,
    miningRatePerHour: config.base_mining_rate_per_hour * epochMultiplier,
    adBoostTokens: config.ad_boost_follow_halving
      ? config.ad_boost_initial_tokens * epochMultiplier
      : config.ad_boost_initial_tokens
  };
}
