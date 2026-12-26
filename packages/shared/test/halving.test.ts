import assert from "node:assert/strict";
import test from "node:test";
import { calculateCurrentEpoch, getEffectiveRates } from "../src/halving.js";
import type { SystemConfig } from "../src/config.js";

const config: SystemConfig = {
  session_duration_hours: 24,
  auth_session_duration_hours: 72,
  base_mining_rate_per_hour: 1,
  halving_threshold_tokens: 100000000,
  halving_multiplier: 0.5,
  manual_halving_epoch_override: null,
  ad_boost_initial_tokens: 0.5,
  ad_boost_follow_halving: true,
  max_rewarded_ads_per_session: 10,
  ad_cooldown_seconds: 60,
  ads_enabled: true,
  referrer_bonus_rate: 0.1,
  referee_signup_bonus: 5,
  max_referral_boost_multiplier: 2,
  tokenomics_allocation_percentages: {
    community_rewards: 55,
    ecosystem_growth: 12,
    liquidity_provision: 10,
    treasury_reserve: 10,
    core_contributors: 8,
    advisors: 3,
    launch_distribution: 2
  },
  tokenomics_ecosystem_vesting_months: 48,
  tokenomics_liquidity_lock_months: 0,
  tokenomics_treasury_release_months: 0,
  tokenomics_contributor_cliff_months: 12,
  tokenomics_contributor_vesting_months: 36,
  tokenomics_advisor_cliff_months: 6,
  tokenomics_advisor_vesting_months: 18,
  tokenomics_launch_unlock_percent: 0,
  tokenomics_reporting_interval_days: 0,
  community_reward_cap_duys: 550000000,
  claim_budget_cap_duys: 550000000,
  referral_visibility_default: "PUBLIC_HANDLE",
  leaderboard_top_n: 100,
  leaderboard_refresh_interval_minutes: 15,
  country_ranking_metric: "TOTAL_MINED",
  country_lock_policy: "LOCK_AFTER_ONBOARDING",
  tge_claim_enabled: false,
  kyc_enabled: true,
  require_kyc_for_claim: true,
  require_wallet_for_claim: true,
  min_claim_amount_duys: 10,
  claim_signature_deadline_seconds: 900,
  kyc_retention_days: 90,
  kyc_max_image_bytes: 10485760,
  kyc_retention_batch_size: 50,
  kyc_upload_url_expiry_seconds: 300,
  kyc_selfie_match_threshold: 0.72,
  kyc_duplicate_match_threshold: 0.82,
  kyc_min_image_quality_score: 0.65,
  kyc_consent_version: "v1",
  maintenance_mode: false
};

test("calculates global halving epochs", () => {
  assert.equal(calculateCurrentEpoch(0, 100000000), 0);
  assert.equal(calculateCurrentEpoch(100000000, 100000000), 1);
  assert.equal(calculateCurrentEpoch("250000000", "100000000"), 2);
});

test("manual epoch override takes precedence", () => {
  assert.equal(calculateCurrentEpoch(250000000, 100000000, 4), 4);
});

test("applies halving to mining and rewarded ad rates", () => {
  const stageOne = getEffectiveRates(0, config);
  assert.equal(stageOne.epoch, 0);
  assert.equal(stageOne.miningRatePerHour, 1);
  assert.equal(stageOne.adBoostTokens, 0.5);

  const stageTwo = getEffectiveRates(100000000, config);
  assert.equal(stageTwo.epoch, 1);
  assert.equal(stageTwo.miningRatePerHour, 0.5);
  assert.equal(stageTwo.adBoostTokens, 0.25);
});
