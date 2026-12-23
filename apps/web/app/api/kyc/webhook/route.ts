import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ApiError, jsonError, readJson, requiredConfigValue } from "@/lib/api";
import { lockUser } from "@/lib/transactions";
import { verifyWebhookSignature } from "@/lib/webhook";
import { getSystemConfig } from "@/lib/system-config";

const callbackSchema = z.object({
  userId: z.string().uuid(),
  providerRef: z.string().trim().min(1).max(255),
  status: z.enum(["APPROVED", "REJECTED"]),
  signature: z.string().min(1)
});

export async function POST(request: Request) {
  try {
    const input = callbackSchema.parse(await readJson(request));
    verifyWebhookSignature(
      process.env.KYC_PROVIDER_WEBHOOK_SECRET,
      JSON.stringify([input.userId, input.providerRef, input.status]),
      input.signature
    );
    const config = await getSystemConfig();
    const countryPolicy = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "country_lock_policy",
      (value): value is string =>
        value === "LOCK_AFTER_ONBOARDING" || value === "LOCK_AFTER_KYC" || value === "ADMIN_ONLY"
    );
    const result = await prisma.$transaction(async (tx) => {
      await lockUser(tx, input.userId);
      const submission = await tx.kycSubmission.findFirst({
        where: { userId: input.userId, providerRef: input.providerRef },
        orderBy: { submittedAt: "desc" }
      });
      if (!submission) throw new ApiError(404, "KYC submission was not found", "submission_not_found");
      if (submission.status === input.status) return { status: submission.status, replay: true };
      if (submission.status === "APPROVED" && input.status === "REJECTED") {
        throw new ApiError(409, "An approved KYC decision cannot be reversed by this callback", "terminal_kyc_status");
      }

      const status = input.status;
      await tx.kycSubmission.update({
        where: { id: submission.id },
        data: { status, reviewedAt: new Date() }
      });
      const account = await tx.user.findUniqueOrThrow({
        where: { id: input.userId },
        select: { unverifiedBalance: true, countryLockedAt: true }
      });
      if (status === "APPROVED") {
        await tx.user.update({
          where: { id: input.userId },
          data: {
            kycStatus: status,
            verifiedBalance: { increment: account.unverifiedBalance },
            unverifiedBalance: 0,
            countryLockedAt: countryPolicy === "LOCK_AFTER_KYC"
              ? account.countryLockedAt ?? new Date()
              : account.countryLockedAt
          }
        });
      } else {
        await tx.user.update({ where: { id: input.userId }, data: { kycStatus: status } });
      }
      return { status, replay: false };
    }, { isolationLevel: "Serializable" });
    return Response.json(result);
  } catch (error) {
    return jsonError(error);
  }
}
