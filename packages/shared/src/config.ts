import { z } from "zod";

export const SYSTEM_CONFIG_KEYS = [
  "session_duration_hours",
  "auth_session_duration_hours",
  "base_mining_rate_per_hour",
  "halving_threshold_tokens",
  "halving_multiplier",
  "manual_halving_epoch_override",
  "ad_boost_initial_tokens",
  "ad_boost_follow_halving",
  "max_rewarded_ads_per_session",
  "ad_cooldown_seconds",
  "ads_enabled",
  "referrer_bonus_rate",
  "referee_signup_bonus",
  "max_referral_boost_multiplier",
  "tokenomics_allocation_percentages",
  "tokenomics_ecosystem_vesting_months",
  "tokenomics_liquidity_lock_months",
  "tokenomics_treasury_release_months",
  "tokenomics_contributor_cliff_months",
  "tokenomics_contributor_vesting_months",
  "tokenomics_advisor_cliff_months",
  "tokenomics_advisor_vesting_months",
  "tokenomics_launch_unlock_percent",
  "tokenomics_reporting_interval_days",
  "community_reward_cap_duys",
  "claim_budget_cap_duys",
  "referral_visibility_default",
  "leaderboard_top_n",
  "leaderboard_refresh_interval_minutes",
  "country_ranking_metric",
  "country_lock_policy",
  "tge_claim_enabled",
  "kyc_enabled",
  "wallet_submission_enabled",
  "require_kyc_for_claim",
  "require_wallet_for_claim",
  "min_claim_amount_duys",
  "claim_signature_deadline_seconds",
  "kyc_retention_days",
  "kyc_max_image_bytes",
  "kyc_retention_batch_size",
  "kyc_upload_url_expiry_seconds",
  "kyc_selfie_match_threshold",
  "kyc_duplicate_match_threshold",
  "kyc_min_image_quality_score",
  "kyc_consent_version",
  "maintenance_mode"
] as const;

export type SystemConfigKey = (typeof SYSTEM_CONFIG_KEYS)[number];

export const SYSTEM_CONFIG_VALUE_TYPES = {
  session_duration_hours: "number",
  auth_session_duration_hours: "number",
  base_mining_rate_per_hour: "number",
  halving_threshold_tokens: "number",
  halving_multiplier: "number",
  manual_halving_epoch_override: "object",
  ad_boost_initial_tokens: "number",
  ad_boost_follow_halving: "boolean",
  max_rewarded_ads_per_session: "integer",
  ad_cooldown_seconds: "integer",
  ads_enabled: "boolean",
  referrer_bonus_rate: "number",
  referee_signup_bonus: "number",
  max_referral_boost_multiplier: "number",
  tokenomics_allocation_percentages: "object",
  tokenomics_ecosystem_vesting_months: "integer",
  tokenomics_liquidity_lock_months: "integer",
  tokenomics_treasury_release_months: "integer",
  tokenomics_contributor_cliff_months: "integer",
  tokenomics_contributor_vesting_months: "integer",
  tokenomics_advisor_cliff_months: "integer",
  tokenomics_advisor_vesting_months: "integer",
  tokenomics_launch_unlock_percent: "integer",
  tokenomics_reporting_interval_days: "integer",
  community_reward_cap_duys: "number",
  claim_budget_cap_duys: "number",
  referral_visibility_default: "string",
  leaderboard_top_n: "integer",
  leaderboard_refresh_interval_minutes: "integer",
  country_ranking_metric: "string",
  country_lock_policy: "string",
  tge_claim_enabled: "boolean",
  kyc_enabled: "boolean",
  wallet_submission_enabled: "boolean",
  require_kyc_for_claim: "boolean",
  require_wallet_for_claim: "boolean",
  min_claim_amount_duys: "number",
  claim_signature_deadline_seconds: "integer",
  kyc_retention_days: "integer",
  kyc_max_image_bytes: "integer",
  kyc_retention_batch_size: "integer",
  kyc_upload_url_expiry_seconds: "integer",
  kyc_selfie_match_threshold: "number",
  kyc_duplicate_match_threshold: "number",
  kyc_min_image_quality_score: "number",
  kyc_consent_version: "string",
  maintenance_mode: "boolean"
} as const satisfies Record<SystemConfigKey, "number" | "integer" | "boolean" | "string" | "object">;

export const systemConfigValueSchemas = {
  session_duration_hours: z.number().positive(),
  auth_session_duration_hours: z.number().positive(),
  base_mining_rate_per_hour: z.number().nonnegative(),
  halving_threshold_tokens: z.number().positive(),
  halving_multiplier: z.number().positive(),
  manual_halving_epoch_override: z.number().int().nonnegative().nullable(),
  ad_boost_initial_tokens: z.number().nonnegative(),
  ad_boost_follow_halving: z.boolean(),
  max_rewarded_ads_per_session: z.number().int().nonnegative(),
  ad_cooldown_seconds: z.number().int().nonnegative(),
  ads_enabled: z.boolean(),
  referrer_bonus_rate: z.number().nonnegative(),
  referee_signup_bonus: z.number().nonnegative(),
  max_referral_boost_multiplier: z.number().positive(),
  tokenomics_allocation_percentages: z.object({
    community_rewards: z.number().int().min(0).max(100),
    ecosystem_growth: z.number().int().min(0).max(100),
    liquidity_provision: z.number().int().min(0).max(100),
    treasury_reserve: z.number().int().min(0).max(100),
    core_contributors: z.number().int().min(0).max(100),
    advisors: z.number().int().min(0).max(100),
    launch_distribution: z.number().int().min(0).max(100)
  }).strict().refine(
    (allocations) => Object.values(allocations).reduce((total, percentage) => total + percentage, 0) === 100,
    "Token allocation percentages must total 100"
  ),
  tokenomics_ecosystem_vesting_months: z.number().int().nonnegative(),
  tokenomics_liquidity_lock_months: z.number().int().nonnegative(),
  tokenomics_treasury_release_months: z.number().int().nonnegative(),
  tokenomics_contributor_cliff_months: z.number().int().nonnegative(),
  tokenomics_contributor_vesting_months: z.number().int().nonnegative(),
  tokenomics_advisor_cliff_months: z.number().int().nonnegative(),
  tokenomics_advisor_vesting_months: z.number().int().nonnegative(),
  tokenomics_launch_unlock_percent: z.number().int().min(0).max(100),
  tokenomics_reporting_interval_days: z.number().int().nonnegative(),
  community_reward_cap_duys: z.number().positive().max(1000000000),
  claim_budget_cap_duys: z.number().positive().max(1000000000),
  referral_visibility_default: z.enum(["PUBLIC_HANDLE", "ANONYMOUS"]),
  leaderboard_top_n: z.number().int().positive(),
  leaderboard_refresh_interval_minutes: z.number().int().positive(),
  country_ranking_metric: z.enum(["TOTAL_MINED", "AVERAGE_PER_USER"]),
  country_lock_policy: z.enum(["LOCK_AFTER_ONBOARDING", "LOCK_AFTER_KYC", "ADMIN_ONLY"]),
  tge_claim_enabled: z.boolean(),
  kyc_enabled: z.boolean(),
  wallet_submission_enabled: z.boolean(),
  require_kyc_for_claim: z.boolean(),
  require_wallet_for_claim: z.boolean(),
  min_claim_amount_duys: z.number().nonnegative(),
  claim_signature_deadline_seconds: z.number().int().positive(),
  kyc_retention_days: z.number().int().positive(),
  kyc_max_image_bytes: z.number().int().positive(),
  kyc_retention_batch_size: z.number().int().positive(),
  kyc_upload_url_expiry_seconds: z.number().int().positive(),
  kyc_selfie_match_threshold: z.number().min(0).max(1),
  kyc_duplicate_match_threshold: z.number().min(0).max(1),
  kyc_min_image_quality_score: z.number().min(0).max(1),
  kyc_consent_version: z.string().trim().min(1).max(64),
  maintenance_mode: z.boolean()
} satisfies Record<SystemConfigKey, z.ZodType>;

export type SystemConfig = {
  session_duration_hours: number;
  auth_session_duration_hours: number;
  base_mining_rate_per_hour: number;
  halving_threshold_tokens: number;
  halving_multiplier: number;
  manual_halving_epoch_override: number | null;
  ad_boost_initial_tokens: number;
  ad_boost_follow_halving: boolean;
  max_rewarded_ads_per_session: number;
  ad_cooldown_seconds: number;
  ads_enabled: boolean;
  referrer_bonus_rate: number;
  referee_signup_bonus: number;
  max_referral_boost_multiplier: number;
  tokenomics_allocation_percentages: {
    community_rewards: number;
    ecosystem_growth: number;
    liquidity_provision: number;
    treasury_reserve: number;
    core_contributors: number;
    advisors: number;
    launch_distribution: number;
  };
  tokenomics_ecosystem_vesting_months: number;
  tokenomics_liquidity_lock_months: number;
  tokenomics_treasury_release_months: number;
  tokenomics_contributor_cliff_months: number;
  tokenomics_contributor_vesting_months: number;
  tokenomics_advisor_cliff_months: number;
  tokenomics_advisor_vesting_months: number;
  tokenomics_launch_unlock_percent: number;
  tokenomics_reporting_interval_days: number;
  community_reward_cap_duys: number;
  claim_budget_cap_duys: number;
  referral_visibility_default: "PUBLIC_HANDLE" | "ANONYMOUS";
  leaderboard_top_n: number;
  leaderboard_refresh_interval_minutes: number;
  country_ranking_metric: "TOTAL_MINED" | "AVERAGE_PER_USER";
  country_lock_policy:
    | "LOCK_AFTER_ONBOARDING"
    | "LOCK_AFTER_KYC"
    | "ADMIN_ONLY";
  tge_claim_enabled: boolean;
  kyc_enabled: boolean;
  wallet_submission_enabled: boolean;
  require_kyc_for_claim: boolean;
  require_wallet_for_claim: boolean;
  min_claim_amount_duys: number;
  claim_signature_deadline_seconds: number;
  kyc_retention_days: number;
  kyc_max_image_bytes: number;
  kyc_retention_batch_size: number;
  kyc_upload_url_expiry_seconds: number;
  kyc_selfie_match_threshold: number;
  kyc_duplicate_match_threshold: number;
  kyc_min_image_quality_score: number;
  kyc_consent_version: string;
  maintenance_mode: boolean;
};
