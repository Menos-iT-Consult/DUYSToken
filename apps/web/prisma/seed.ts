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
  { key: "require_kyc_for_claim", value: true, valueType: "boolean", category: "KYC, Claims & Platform Gates", description: "Require approved KYC for claims." },
  { key: "require_wallet_for_claim", value: true, valueType: "boolean", category: "KYC, Claims & Platform Gates", description: "Require verified wallet for claims." },
  { key: "min_claim_amount_duys", value: 10, valueType: "number", category: "KYC, Claims & Platform Gates", description: "Minimum claimable balance." },
  { key: "claim_signature_deadline_seconds", value: 900, valueType: "integer", category: "KYC, Claims & Platform Gates", description: "EIP-712 claim signature lifetime." },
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
