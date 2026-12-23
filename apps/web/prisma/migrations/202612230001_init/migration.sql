CREATE TYPE "UserRole" AS ENUM (
  'USER',
  'ANALYST',
  'OPS_MODERATOR',
  'SUPER_ADMIN'
);

CREATE TYPE "KycStatus" AS ENUM (
  'NOT_STARTED',
  'PENDING',
  'APPROVED',
  'REJECTED'
);

CREATE TYPE "ReferralVisibility" AS ENUM (
  'SHOW_MINED',
  'ANONYMOUS'
);

CREATE TYPE "MiningLogType" AS ENUM (
  'SESSION_CLAIM',
  'AD_BOOST',
  'REFERRAL_BONUS',
  'ADMIN_ADJUSTMENT',
  'CLAWBACK'
);

CREATE TYPE "ClaimStatus" AS ENUM (
  'SIGNED',
  'SUBMITTED',
  'CONFIRMED',
  'FAILED'
);

CREATE TABLE "User" (
  "id" UUID NOT NULL,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT,
  "oauthProvider" TEXT,
  "oauthSubject" TEXT,
  "displayName" TEXT,
  "referralCode" TEXT NOT NULL,
  "referredById" UUID,
  "countryCode" CHAR(2),
  "countryLockedAt" TIMESTAMP(3),
  "walletAddress" VARCHAR(42),
  "walletVerifiedAt" TIMESTAMP(3),
  "kycStatus" "KycStatus" NOT NULL DEFAULT 'NOT_STARTED',
  "referralVisibility" "ReferralVisibility" NOT NULL DEFAULT 'SHOW_MINED',
  "unverifiedBalance" DECIMAL(28,8) NOT NULL DEFAULT 0,
  "verifiedBalance" DECIMAL(28,8) NOT NULL DEFAULT 0,
  "totalMined" DECIMAL(28,8) NOT NULL DEFAULT 0,
  "isMining" BOOLEAN NOT NULL DEFAULT FALSE,
  "sessionStartedAt" TIMESTAMP(3),
  "sessionEndsAt" TIMESTAMP(3),
  "adsWatchedInSession" INTEGER NOT NULL DEFAULT 0,
  "role" "UserRole" NOT NULL DEFAULT 'USER',
  "isBanned" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "User_referralCode_key" ON "User"("referralCode");
CREATE UNIQUE INDEX "User_walletAddress_key" ON "User"("walletAddress");
CREATE INDEX "User_countryCode_isBanned_totalMined_idx"
  ON "User"("countryCode", "isBanned", "totalMined" DESC);
CREATE INDEX "User_referredById_idx" ON "User"("referredById");
CREATE INDEX "User_kycStatus_idx" ON "User"("kycStatus");

ALTER TABLE "User"
  ADD CONSTRAINT "User_referredById_fkey"
  FOREIGN KEY ("referredById") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "MiningLog" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "type" "MiningLogType" NOT NULL,
  "amount" DECIMAL(28,8) NOT NULL,
  "epochSnapshot" INTEGER NOT NULL,
  "rateSnapshot" DECIMAL(28,8) NOT NULL,
  "idempotencyKey" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MiningLog_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "MiningLog_idempotencyKey_key"
  ON "MiningLog"("idempotencyKey");
CREATE INDEX "MiningLog_userId_createdAt_idx"
  ON "MiningLog"("userId", "createdAt" DESC);
CREATE INDEX "MiningLog_type_createdAt_idx"
  ON "MiningLog"("type", "createdAt" DESC);

ALTER TABLE "MiningLog"
  ADD CONSTRAINT "MiningLog_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "AdVerification" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "sessionId" UUID NOT NULL,
  "provider" TEXT NOT NULL,
  "providerTxId" TEXT NOT NULL,
  "rewardAmount" DECIMAL(28,8) NOT NULL,
  "verifiedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AdVerification_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AdVerification_providerTxId_key"
  ON "AdVerification"("providerTxId");
CREATE INDEX "AdVerification_userId_verifiedAt_idx"
  ON "AdVerification"("userId", "verifiedAt" DESC);
CREATE INDEX "AdVerification_sessionId_idx" ON "AdVerification"("sessionId");

ALTER TABLE "AdVerification"
  ADD CONSTRAINT "AdVerification_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "KycSubmission" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "providerRef" TEXT NOT NULL,
  "status" "KycStatus" NOT NULL,
  "reviewerId" UUID,
  "notes" TEXT,
  "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt" TIMESTAMP(3),
  CONSTRAINT "KycSubmission_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "KycSubmission_userId_submittedAt_idx"
  ON "KycSubmission"("userId", "submittedAt" DESC);
CREATE INDEX "KycSubmission_status_submittedAt_idx"
  ON "KycSubmission"("status", "submittedAt" DESC);

ALTER TABLE "KycSubmission"
  ADD CONSTRAINT "KycSubmission_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KycSubmission"
  ADD CONSTRAINT "KycSubmission_reviewerId_fkey"
  FOREIGN KEY ("reviewerId") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "ClaimTransaction" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "walletAddress" VARCHAR(42) NOT NULL,
  "amount" DECIMAL(28,8) NOT NULL,
  "nonce" INTEGER NOT NULL,
  "signature" TEXT,
  "txHash" TEXT,
  "status" "ClaimStatus" NOT NULL DEFAULT 'SIGNED',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ClaimTransaction_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ClaimTransaction_userId_nonce_key"
  ON "ClaimTransaction"("userId", "nonce");
CREATE INDEX "ClaimTransaction_status_createdAt_idx"
  ON "ClaimTransaction"("status", "createdAt" DESC);
CREATE INDEX "ClaimTransaction_walletAddress_idx"
  ON "ClaimTransaction"("walletAddress");

ALTER TABLE "ClaimTransaction"
  ADD CONSTRAINT "ClaimTransaction_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "User"
  ADD COLUMN "miningSessionId" UUID,
  ADD COLUMN "miningStartIdempotencyKey" TEXT;

CREATE UNIQUE INDEX "User_miningSessionId_key"
  ON "User"("miningSessionId");

CREATE TABLE "WalletChallenge" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "walletAddress" VARCHAR(42) NOT NULL,
  "nonce" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "consumedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WalletChallenge_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "WalletChallenge_nonce_key"
  ON "WalletChallenge"("nonce");
CREATE INDEX "WalletChallenge_userId_createdAt_idx"
  ON "WalletChallenge"("userId", "createdAt" DESC);
CREATE INDEX "WalletChallenge_expiresAt_idx"
  ON "WalletChallenge"("expiresAt");

ALTER TABLE "WalletChallenge"
  ADD CONSTRAINT "WalletChallenge_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "SystemConfig" (
  "key" TEXT NOT NULL,
  "valueJson" JSONB NOT NULL,
  "valueType" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "updatedBy" UUID,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SystemConfig_pkey" PRIMARY KEY ("key")
);

CREATE INDEX "SystemConfig_category_idx" ON "SystemConfig"("category");

CREATE TABLE "AdminAuditLog" (
  "id" UUID NOT NULL,
  "adminId" UUID NOT NULL,
  "key" TEXT NOT NULL,
  "oldValue" JSONB NOT NULL,
  "newValue" JSONB NOT NULL,
  "ipAddress" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AdminAuditLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AdminAuditLog_adminId_createdAt_idx"
  ON "AdminAuditLog"("adminId", "createdAt" DESC);
CREATE INDEX "AdminAuditLog_key_createdAt_idx"
  ON "AdminAuditLog"("key", "createdAt" DESC);

ALTER TABLE "AdminAuditLog"
  ADD CONSTRAINT "AdminAuditLog_adminId_fkey"
  FOREIGN KEY ("adminId") REFERENCES "User"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE MATERIALIZED VIEW mv_individual_leaderboard AS
SELECT
  id,
  "displayName" AS display_name,
  "countryCode" AS country_code,
  "totalMined" AS total_mined,
  "verifiedBalance" AS verified_balance,
  ROW_NUMBER() OVER (
    ORDER BY "totalMined" DESC, id ASC
  )::BIGINT AS rank
FROM "User"
WHERE "isBanned" = FALSE
ORDER BY "totalMined" DESC, id ASC;

CREATE UNIQUE INDEX mv_individual_leaderboard_id_idx
ON mv_individual_leaderboard(id);

CREATE MATERIALIZED VIEW mv_country_leaderboard AS
SELECT
  "countryCode" AS country_code,
  SUM("totalMined") AS total_mined,
  COUNT(*)::BIGINT AS user_count,
  COUNT(*) FILTER (WHERE "isMining")::BIGINT AS active_miners_count,
  AVG("totalMined") AS avg_per_user
FROM "User"
WHERE "isBanned" = FALSE
  AND "countryCode" IS NOT NULL
GROUP BY "countryCode"
ORDER BY SUM("totalMined") DESC;

CREATE UNIQUE INDEX mv_country_leaderboard_country_idx
ON mv_country_leaderboard(country_code);
