import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

type ConfigSeed = {
  key: string;
  value: unknown;
  valueType: "number" | "string" | "boolean" | "integer" | "object";
  category: string;
  description: string;
};

const CONFIG_SEEDS: ConfigSeed[] = [
  { key: "session_duration_hours", value: 24, valueType: "number", category: "Mining & Halving", description: "Duration of one cloud reward session." },
  { key: "auth_session_duration_hours", value: 72, valueType: "number", category: "Authentication", description: "Lifetime of a signed user session." },
  { key: "base_mining_rate_per_hour", value: 1, valueType: "number", category: "Mining & Halving", description: "Initial reward rate per hour before epoch scaling." },
  { key: "halving_threshold_tokens", value: 100000000, valueType: "number", category: "Mining & Halving", description: "Global mined total required for a halving epoch." },
  { key: "halving_multiplier", value: 0.5, valueType: "number", category: "Mining & Halving", description: "Rate multiplier applied at each epoch." },
  { key: "manual_halving_epoch_override", value: null, valueType: "object", category: "Mining & Halving", description: "Optional manual epoch override." },
  { key: "ad_boost_initial_tokens", value: 0.5, valueType: "number", category: "Rewarded Ads", description: "Initial rewarded ad boost." },
  { key: "ad_boost_follow_halving", value: true, valueType: "boolean", category: "Rewarded Ads", description: "Whether ad boosts follow halving epochs." },
  { key: "max_rewarded_ads_per_session", value: 10, valueType: "integer", category: "Rewarded Ads", description: "Maximum rewarded ads in one session." },
  { key: "ad_cooldown_seconds", value: 60, valueType: "integer", category: "Rewarded Ads", description: "Minimum delay between rewarded ads." },
  { key: "ads_enabled", value: true, valueType: "boolean", category: "Rewarded Ads", description: "Whether rewarded ads are enabled." },
  { key: "referrer_bonus_rate", value: 0.1, valueType: "number", category: "Referrals", description: "Referrer bonus rate." },
  { key: "referee_signup_bonus", value: 5, valueType: "number", category: "Referrals", description: "One-time referee signup bonus." },
  { key: "max_referral_boost_multiplier", value: 2, valueType: "number", category: "Referrals", description: "Maximum referral boost multiplier." },
  { key: "referral_visibility_default", value: "PUBLIC_HANDLE", valueType: "string", category: "Referrals", description: "Default referral visibility mode." },
  { key: "leaderboard_top_n", value: 100, valueType: "integer", category: "Leaderboards & Country", description: "Maximum users in ranked leaderboards." },
  { key: "leaderboard_refresh_interval_minutes", value: 15, valueType: "integer", category: "Leaderboards & Country", description: "Materialized view refresh interval." },
  { key: "country_ranking_metric", value: "TOTAL_MINED", valueType: "string", category: "Leaderboards & Country", description: "Country leaderboard ranking metric." },
  { key: "country_lock_policy", value: "LOCK_AFTER_ONBOARDING", valueType: "string", category: "Leaderboards & Country", description: "Country reassignment lock policy." },
  { key: "tge_claim_enabled", value: false, valueType: "boolean", category: "KYC, Claims & Platform Gates", description: "Whether on-chain claims are enabled." },
  { key: "kyc_enabled", value: true, valueType: "boolean", category: "KYC, Claims & Platform Gates", description: "Whether new KYC applications and evidence submissions are enabled." },
  { key: "wallet_submission_enabled", value: false, valueType: "boolean", category: "KYC, Claims & Platform Gates", description: "Whether users may submit and verify wallet addresses." },
  { key: "require_kyc_for_claim", value: true, valueType: "boolean", category: "KYC, Claims & Platform Gates", description: "Require approved KYC for claims." },
  { key: "require_wallet_for_claim", value: true, valueType: "boolean", category: "KYC, Claims & Platform Gates", description: "Require verified wallet for claims." },
  { key: "min_claim_amount_duys", value: 10, valueType: "number", category: "KYC, Claims & Platform Gates", description: "Minimum claimable balance." },
  { key: "claim_signature_deadline_seconds", value: 900, valueType: "integer", category: "KYC, Claims & Platform Gates", description: "EIP-712 claim signature lifetime." },
  { key: "kyc_retention_days", value: 90, valueType: "integer", category: "KYC, Claims & Platform Gates", description: "Days to retain KYC evidence and biometric templates after final decision." },
  { key: "kyc_max_image_bytes", value: 10485760, valueType: "integer", category: "KYC, Claims & Platform Gates", description: "Maximum allowed size per KYC image." },
  { key: "kyc_retention_batch_size", value: 50, valueType: "integer", category: "KYC, Claims & Platform Gates", description: "Maximum KYC evidence deletion cases processed per scheduled run." },
  { key: "kyc_upload_url_expiry_seconds", value: 300, valueType: "integer", category: "KYC, Claims & Platform Gates", description: "Lifetime of a presigned private evidence upload URL." },
  { key: "kyc_selfie_match_threshold", value: 0.72, valueType: "number", category: "KYC, Claims & Platform Gates", description: "Minimum similarity signal for an ID-to-selfie face match; calibrate for deployed model." },
  { key: "kyc_duplicate_match_threshold", value: 0.82, valueType: "number", category: "KYC, Claims & Platform Gates", description: "Similarity signal for possible repeated face across retained applications; calibrate for deployed model." },
  { key: "kyc_min_image_quality_score", value: 0.65, valueType: "number", category: "KYC, Claims & Platform Gates", description: "Minimum image quality score; calibrate with deployed image pipeline." },
  { key: "kyc_consent_version", value: "v1", valueType: "string", category: "KYC, Claims & Platform Gates", description: "Version of the biometric-processing consent text." },
  { key: "maintenance_mode", value: false, valueType: "boolean", category: "KYC, Claims & Platform Gates", description: "Whether public mutations are paused." }
];

async function main() {
  const email = process.env.SUPER_ADMIN_EMAIL;
  const password = process.env.SUPER_ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error(
      "SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD are required for database seeding"
    );
  }
  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.upsert({
    where: { email },
    update: {
      role: "SUPER_ADMIN",
      isBanned: false
    },
    create: {
      email,
      passwordHash,
      referralCode: "DUYSADMIN",
      username: "DUYSADMIN",
      displayName: "DUYS Super Admin",
      role: "SUPER_ADMIN",
      kycStatus: "APPROVED"
    }
  });

  for (const config of CONFIG_SEEDS) {
    await prisma.systemConfig.upsert({
      where: { key: config.key },
      update: {},
      create: {
        key: config.key,
        valueJson: config.value as never,
        valueType: config.valueType,
        category: config.category,
        description: config.description
      }
    });
  }

  console.log(`Seeded $DUYS configuration and administrator ${email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
