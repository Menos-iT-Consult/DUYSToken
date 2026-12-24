CREATE TYPE "KycScreeningStatus" AS ENUM (
  'NOT_STARTED',
  'MANUAL_REVIEW',
  'QUEUED',
  'PROCESSING',
  'CLEAR',
  'REVIEW_REQUIRED',
  'FAILED'
);

CREATE TYPE "KycEvidenceType" AS ENUM (
  'ID_FRONT',
  'ID_BACK',
  'SELFIE'
);

CREATE TYPE "KycEvidenceUploadStatus" AS ENUM (
  'PENDING',
  'UPLOADED'
);

ALTER TABLE "KycSubmission"
  ALTER COLUMN "providerRef" DROP NOT NULL,
  ALTER COLUMN "status" SET DEFAULT 'PENDING',
  ADD COLUMN "screeningStatus" "KycScreeningStatus" NOT NULL DEFAULT 'NOT_STARTED',
  ADD COLUMN "screeningFindings" JSONB,
  ADD COLUMN "privacyAcceptedAt" TIMESTAMP(3),
  ADD COLUMN "consentAt" TIMESTAMP(3),
  ADD COLUMN "consentVersion" TEXT,
  ADD COLUMN "retentionDeleteAt" TIMESTAMP(3),
  ADD COLUMN "evidenceDeletedAt" TIMESTAMP(3);

DROP INDEX IF EXISTS "KycSubmission_status_submittedAt_idx";
CREATE INDEX "KycSubmission_status_screeningStatus_submittedAt_idx"
  ON "KycSubmission"("status", "screeningStatus", "submittedAt" ASC);

CREATE TABLE "KycEvidence" (
  "id" UUID NOT NULL,
  "submissionId" UUID NOT NULL,
  "type" "KycEvidenceType" NOT NULL,
  "objectKey" TEXT NOT NULL,
  "contentType" TEXT NOT NULL,
  "sizeBytes" BIGINT NOT NULL,
  "checksumSha256" TEXT NOT NULL,
  "uploadStatus" "KycEvidenceUploadStatus" NOT NULL DEFAULT 'PENDING',
  "uploadedAt" TIMESTAMP(3),
  "deletedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "KycEvidence_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "KycEvidence_objectKey_key" ON "KycEvidence"("objectKey");
CREATE UNIQUE INDEX "KycEvidence_submissionId_type_key"
  ON "KycEvidence"("submissionId", "type");
CREATE INDEX "KycEvidence_submissionId_uploadStatus_idx"
  ON "KycEvidence"("submissionId", "uploadStatus");
CREATE INDEX "KycEvidence_deletedAt_idx" ON "KycEvidence"("deletedAt");

ALTER TABLE "KycEvidence"
  ADD CONSTRAINT "KycEvidence_submissionId_fkey"
  FOREIGN KEY ("submissionId") REFERENCES "KycSubmission"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "KycFaceTemplate" (
  "id" UUID NOT NULL,
  "submissionId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "encryptedEmbedding" BYTEA NOT NULL,
  "encryptionKeyVersion" TEXT NOT NULL,
  "modelVersion" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3),
  "deletedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "KycFaceTemplate_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "KycFaceTemplate_submissionId_key"
  ON "KycFaceTemplate"("submissionId");
CREATE INDEX "KycFaceTemplate_userId_expiresAt_idx"
  ON "KycFaceTemplate"("userId", "expiresAt");
CREATE INDEX "KycFaceTemplate_expiresAt_deletedAt_idx"
  ON "KycFaceTemplate"("expiresAt", "deletedAt");

ALTER TABLE "KycFaceTemplate"
  ADD CONSTRAINT "KycFaceTemplate_submissionId_fkey"
  FOREIGN KEY ("submissionId") REFERENCES "KycSubmission"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KycFaceTemplate"
  ADD CONSTRAINT "KycFaceTemplate_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "KycAuditLog" (
  "id" UUID NOT NULL,
  "submissionId" UUID NOT NULL,
  "actorId" UUID,
  "actorType" TEXT NOT NULL DEFAULT 'USER',
  "event" TEXT NOT NULL,
  "details" JSONB NOT NULL,
  "ipAddress" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "KycAuditLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "KycAuditLog_submissionId_createdAt_idx"
  ON "KycAuditLog"("submissionId", "createdAt" DESC);
CREATE INDEX "KycAuditLog_actorId_createdAt_idx"
  ON "KycAuditLog"("actorId", "createdAt" DESC);

ALTER TABLE "KycAuditLog"
  ADD CONSTRAINT "KycAuditLog_submissionId_fkey"
  FOREIGN KEY ("submissionId") REFERENCES "KycSubmission"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "KycAuditLog"
  ADD CONSTRAINT "KycAuditLog_actorId_fkey"
  FOREIGN KEY ("actorId") REFERENCES "User"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
