ALTER TABLE "KycSubmission"
  ADD COLUMN "livenessNonce" TEXT,
  ADD COLUMN "livenessCompletedAt" TIMESTAMP(3);

ALTER TABLE "KycEvidence"
  ADD COLUMN "livenessVerified" BOOLEAN NOT NULL DEFAULT false;
