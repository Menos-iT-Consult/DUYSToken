ALTER TABLE "User"
  ADD COLUMN "miningSessionId" UUID,
  ADD COLUMN "miningStartIdempotencyKey" TEXT;

CREATE UNIQUE INDEX "User_miningSessionId_key" ON "User"("miningSessionId");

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

CREATE UNIQUE INDEX "WalletChallenge_nonce_key" ON "WalletChallenge"("nonce");
CREATE INDEX "WalletChallenge_userId_createdAt_idx"
  ON "WalletChallenge"("userId", "createdAt" DESC);
CREATE INDEX "WalletChallenge_expiresAt_idx" ON "WalletChallenge"("expiresAt");

ALTER TABLE "WalletChallenge"
  ADD CONSTRAINT "WalletChallenge_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
