ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "miningSessionId" UUID,
  ADD COLUMN IF NOT EXISTS "miningStartIdempotencyKey" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "User_miningSessionId_key" ON "User"("miningSessionId");

CREATE TABLE IF NOT EXISTS "WalletChallenge" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "walletAddress" VARCHAR(42) NOT NULL,
  "nonce" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "consumedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WalletChallenge_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "WalletChallenge_nonce_key" ON "WalletChallenge"("nonce");
CREATE INDEX IF NOT EXISTS "WalletChallenge_userId_createdAt_idx"
  ON "WalletChallenge"("userId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "WalletChallenge_expiresAt_idx" ON "WalletChallenge"("expiresAt");

DO $$
BEGIN
  ALTER TABLE "WalletChallenge"
    ADD CONSTRAINT "WalletChallenge_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
