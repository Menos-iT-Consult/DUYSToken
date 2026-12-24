ALTER TYPE "MiningLogType" ADD VALUE 'TASK_REWARD';

CREATE TYPE "MiningTaskType" AS ENUM (
  'FOLLOW_ACCOUNT',
  'READ_POST',
  'REACT_TO_POST',
  'SHARE_POST'
);

CREATE TABLE "MiningTask" (
  "id" UUID NOT NULL,
  "title" VARCHAR(120) NOT NULL,
  "description" VARCHAR(1000) NOT NULL,
  "type" "MiningTaskType" NOT NULL,
  "referenceUrl" VARCHAR(2048) NOT NULL,
  "rewardAmount" DECIMAL(28,8) NOT NULL,
  "isOpen" BOOLEAN NOT NULL DEFAULT true,
  "createdById" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MiningTask_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MiningTaskCompletion" (
  "id" UUID NOT NULL,
  "taskId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "submittedUrl" VARCHAR(2048) NOT NULL,
  "rewardAmount" DECIMAL(28,8) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MiningTaskCompletion_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "MiningTask_isOpen_createdAt_idx"
  ON "MiningTask"("isOpen", "createdAt" DESC);
CREATE UNIQUE INDEX "MiningTaskCompletion_taskId_userId_key"
  ON "MiningTaskCompletion"("taskId", "userId");
CREATE INDEX "MiningTaskCompletion_userId_createdAt_idx"
  ON "MiningTaskCompletion"("userId", "createdAt" DESC);

ALTER TABLE "MiningTask"
  ADD CONSTRAINT "MiningTask_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "User"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MiningTaskCompletion"
  ADD CONSTRAINT "MiningTaskCompletion_taskId_fkey"
  FOREIGN KEY ("taskId") REFERENCES "MiningTask"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MiningTaskCompletion"
  ADD CONSTRAINT "MiningTaskCompletion_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "SystemConfig" (
  "key",
  "valueJson",
  "valueType",
  "category",
  "description",
  "updatedAt"
) VALUES (
  'kyc_enabled',
  'true'::jsonb,
  'boolean',
  'KYC, Claims & Platform Gates',
  'Whether new KYC applications and evidence submissions are enabled.',
  CURRENT_TIMESTAMP
) ON CONFLICT ("key") DO NOTHING;
