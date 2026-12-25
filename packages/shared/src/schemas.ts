import { z } from "zod";

export const isoCountryCodeSchema = z.string().regex(/^[A-Z]{2}$/);

export const onboardingSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  username: z.string().trim().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{2,39}$/),
  countryCode: isoCountryCodeSchema,
  referralCode: z.string().trim().transform((code) => code.toUpperCase()).optional()
});

export const miningIdempotencySchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(128)
});

export const miningTaskTypes = [
  "FOLLOW_ACCOUNT",
  "READ_POST",
  "REACT_TO_POST",
  "SHARE_POST"
] as const;

export const miningTaskRewardSchema = z.string().refine((value) => {
  if (!/^(?:0|[1-9]\d{0,19})(?:\.\d{1,8})?$/.test(value)) return false;
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole) > 0n || /[1-9]/.test(fraction);
}, "Reward must be greater than zero with at most 8 decimal places.");

export const miningTaskCompletionSchema = z.object({
  taskId: z.string().uuid(),
  verificationUrl: z.string().trim().min(1).max(2048)
});

export const walletChallengeSchema = z.object({
  walletAddress: z.string().regex(/^0x[a-zA-Z0-9]{40}$/)
});

export const walletVerifySchema = walletChallengeSchema.extend({
  challengeId: z.string().uuid(),
  signature: z.string().regex(/^0x[a-fA-F0-9]+$/)
});

export const kycSubmissionSchema = z.object({
  acceptPrivacyPolicy: z.literal(true),
  biometricConsent: z.boolean()
});

export const kycEvidenceUploadSchema = z.object({
  submissionId: z.string().uuid(),
  type: z.enum(["ID_FRONT", "ID_BACK", "SELFIE"]),
  contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  sizeBytes: z.number().int().positive(),
  checksumSha256: z.string().regex(/^[a-fA-F0-9]{64}$/),
  livenessNonce: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/).optional(),
  livenessProof: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/).optional()
});

export const kycEvidenceCompleteSchema = z.object({
  evidenceId: z.string().uuid()
});

export const kycSubmitSchema = z.object({
  submissionId: z.string().uuid()
});

export const kycReviewSchema = z.object({
  submissionId: z.string().uuid(),
  decision: z.enum(["APPROVED", "REJECTED"]),
  reason: z.string().trim().min(10).max(2000)
});

export const adWebhookSchema = z.object({
  provider: z.string().trim().min(1).max(80),
  providerTxId: z.string().trim().min(1).max(255),
  sessionId: z.string().uuid(),
  signature: z.string().trim().min(1)
});

export const claimPrepareSchema = z.object({
  walletAddress: z.string().regex(/^0x[a-zA-Z0-9]{40}$/)
});

export const referralVisibilitySchema = z.object({
  visibility: z.enum(["SHOW_MINED", "ANONYMOUS"])
});

export const adminConfigUpdateSchema = z.object({
  key: z.string().trim().min(1).max(100),
  value: z.union([z.string(), z.number(), z.boolean(), z.null(), z.record(z.string(), z.unknown())]),
  confirmationToken: z.string().optional()
});
