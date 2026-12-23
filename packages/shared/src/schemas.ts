import { z } from "zod";

export const isoCountryCodeSchema = z.string().regex(/^[A-Z]{2}$/);

export const onboardingSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  countryCode: isoCountryCodeSchema,
  referralCode: z.string().trim().optional()
});

export const miningIdempotencySchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(128)
});

export const walletChallengeSchema = z.object({
  walletAddress: z.string().regex(/^0x[a-zA-Z0-9]{40}$/)
});

export const walletVerifySchema = walletChallengeSchema.extend({
  challengeId: z.string().uuid(),
  signature: z.string().regex(/^0x[a-fA-F0-9]+$/)
});

export const kycSubmissionSchema = z.object({
  providerRef: z.string().trim().min(1).max(255)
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
