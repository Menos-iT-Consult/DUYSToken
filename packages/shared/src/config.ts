import { z } from "zod";

export const SYSTEM_CONFIG_KEYS = [
  "session_duration_hours",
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
  "referral_visibility_default",
  "leaderboard_top_n",
  "leaderboard_refresh_interval_minutes",
  "country_ranking_metric",
  "country_lock_policy",
  "tge_claim_enabled",
  "require_kyc_for_claim",
  "require_wallet_for_claim",
  "min_claim_amount_duys",
  "claim_signature_deadline_seconds",
  "maintenance_mode"
] as const;

export type SystemConfigKey = (typeof SYSTEM_CONFIG_KEYS)[number];

export const SYSTEM_CONFIG_VALUE_TYPES = {
  session_duration_hours: "number",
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
  referral_visibility_default: "string",
  leaderboard_top_n: "integer",
  leaderboard_refresh_interval_minutes: "integer",
  country_ranking_metric: "string",
  country_lock_policy: "string",
  tge_claim_enabled: "boolean",
  require_kyc_for_claim: "boolean",
  require_wallet_for_claim: "boolean",
  min_claim_amount_duys: "number",
  claim_signature_deadline_seconds: "integer",
  maintenance_mode: "boolean"
} as const satisfies Record<SystemConfigKey, "number" | "integer" | "boolean" | "string" | "object">;

export const systemConfigValueSchemas = {
  session_duration_hours: z.number().positive(),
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
  referral_visibility_default: z.enum(["PUBLIC_HANDLE", "ANONYMOUS"]),
  leaderboard_top_n: z.number().int().positive(),
  leaderboard_refresh_interval_minutes: z.number().int().positive(),
  country_ranking_metric: z.enum(["TOTAL_MINED", "AVERAGE_PER_USER"]),
  country_lock_policy: z.enum(["LOCK_AFTER_ONBOARDING", "LOCK_AFTER_KYC", "ADMIN_ONLY"]),
  tge_claim_enabled: z.boolean(),
  require_kyc_for_claim: z.boolean(),
  require_wallet_for_claim: z.boolean(),
  min_claim_amount_duys: z.number().nonnegative(),
  claim_signature_deadline_seconds: z.number().int().positive(),
  maintenance_mode: z.boolean()
} satisfies Record<SystemConfigKey, z.ZodType>;

export type SystemConfig = {
  session_duration_hours: number;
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
  referral_visibility_default: "PUBLIC_HANDLE" | "ANONYMOUS";
  leaderboard_top_n: number;
  leaderboard_refresh_interval_minutes: number;
  country_ranking_metric: "TOTAL_MINED" | "AVERAGE_PER_USER";
  country_lock_policy:
    | "LOCK_AFTER_ONBOARDING"
    | "LOCK_AFTER_KYC"
    | "ADMIN_ONLY";
  tge_claim_enabled: boolean;
  require_kyc_for_claim: boolean;
  require_wallet_for_claim: boolean;
  min_claim_amount_duys: number;
  claim_signature_deadline_seconds: number;
  maintenance_mode: boolean;
};
