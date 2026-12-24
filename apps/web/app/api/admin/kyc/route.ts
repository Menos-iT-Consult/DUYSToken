import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import {
  ApiError,
  getClientIp,
  jsonError,
  readJson,
  requiredConfigValue,
  isFiniteNumber
} from "@/lib/api";
import { getSystemConfig } from "@/lib/system-config";
import { lockUser } from "@/lib/transactions";
import { kycReviewSchema } from "@duys/shared";

const queueFilterSchema = z.enum(["PENDING", "APPROVED", "REJECTED"]).optional();

export async function GET(request: Request) {
  try {
    const reviewer = await requireRole(request, ["OPS_MODERATOR", "SUPER_ADMIN"]);
    const url = new URL(request.url);
    const status = queueFilterSchema.parse(url.searchParams.get("status") ?? undefined);
    const submissions = await prisma.kycSubmission.findMany({
      where: status ? { status } : { status: "PENDING" },
      orderBy: [{ screeningStatus: "desc" }, { submittedAt: "asc" }],
      take: 100,
      select: {
        id: true,
        status: true,
        screeningStatus: true,
        screeningFindings: true,
        consentAt: true,
        submittedAt: true,
        user: { select: { id: true, email: true, displayName: true, countryCode: true } },
        evidence: {
          where: { deletedAt: null, uploadStatus: "UPLOADED" },
          select: { id: true, type: true, contentType: true, sizeBytes: true, uploadedAt: true }
        }
      }
    });
    if (submissions.length > 0) {
      await prisma.kycAuditLog.createMany({
        data: submissions.map((submission) => ({
          submissionId: submission.id,
          actorId: reviewer.id,
          event: "REVIEW_QUEUE_ACCESSED",
          details: {},
          ipAddress: getClientIp(request)
        }))
      });
    }

    return Response.json({
      submissions: submissions.map((submission) => ({
        ...submission,
        evidence: submission.evidence.map((evidence) => ({
          ...evidence,
          sizeBytes: Number(evidence.sizeBytes)
        }))
      }))
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const reviewer = await requireRole(request, ["OPS_MODERATOR", "SUPER_ADMIN"]);
    const input = kycReviewSchema.parse(await readJson(request));
    const config = await getSystemConfig();
    const values = config as unknown as Record<string, unknown>;
    const retentionDays = requiredConfigValue(
      values,
      "kyc_retention_days",
      (value): value is number => isFiniteNumber(value) && Number.isInteger(value) && value > 0
    );
    const countryLockPolicy = requiredConfigValue(
      values,
      "country_lock_policy",
      (value): value is string =>
        value === "LOCK_AFTER_ONBOARDING" || value === "LOCK_AFTER_KYC" || value === "ADMIN_ONLY"
    );
    const now = new Date();
    const retentionDeleteAt = new Date(now.getTime() + retentionDays * 24 * 60 * 60 * 1000);

    const result = await prisma.$transaction(async (tx) => {
      const currentSubmission = await tx.kycSubmission.findUnique({
        where: { id: input.submissionId },
        select: { userId: true, status: true }
      });
      if (!currentSubmission) {
        throw new ApiError(404, "KYC application was not found", "kyc_submission_not_found");
      }
      await lockUser(tx, currentSubmission.userId);
      await tx.$queryRaw`SELECT "id" FROM "KycSubmission" WHERE "id" = ${input.submissionId}::uuid FOR UPDATE`;

      const submission = await tx.kycSubmission.findUniqueOrThrow({
        where: { id: input.submissionId }
      });
      if (submission.status !== "PENDING") {
        throw new ApiError(409, "This KYC application has already been decided", "kyc_already_decided");
      }
      if (["NOT_STARTED", "QUEUED", "PROCESSING"].includes(submission.screeningStatus)) {
        throw new ApiError(409, "Screening is not ready for a reviewer decision", "screening_incomplete");
      }
      const evidenceTypes = await tx.kycEvidence.findMany({
        where: { submissionId: submission.id, uploadStatus: "UPLOADED", deletedAt: null },
        select: { type: true }
      });
      const hasId = evidenceTypes.some((item) => item.type === "ID_FRONT");
      const hasSelfie = evidenceTypes.some((item) => item.type === "SELFIE");
      if (!hasId || !hasSelfie) {
        throw new ApiError(409, "Required ID and selfie evidence is unavailable", "evidence_incomplete");
      }

      const account = await tx.user.findUniqueOrThrow({
        where: { id: submission.userId },
        select: {
          kycStatus: true,
          unverifiedBalance: true,
          countryLockedAt: true
        }
      });
      if (account.kycStatus === "APPROVED") {
        throw new ApiError(409, "This account is already KYC approved", "kyc_already_approved");
      }

      const approved = input.decision === "APPROVED";
      await tx.kycSubmission.update({
        where: { id: submission.id },
        data: {
          status: input.decision,
          reviewerId: reviewer.id,
          notes: input.reason,
          reviewedAt: now,
          retentionDeleteAt
        }
      });
      await tx.kycFaceTemplate.updateMany({
        where: { submissionId: submission.id, deletedAt: null },
        data: { expiresAt: retentionDeleteAt }
      });
      await tx.user.update({
        where: { id: submission.userId },
        data: approved
          ? {
              kycStatus: "APPROVED",
              verifiedBalance: { increment: account.unverifiedBalance },
              unverifiedBalance: 0,
              countryLockedAt: countryLockPolicy === "LOCK_AFTER_KYC"
                ? account.countryLockedAt ?? now
                : account.countryLockedAt
            }
          : { kycStatus: "REJECTED" }
      });
      await tx.kycAuditLog.create({
        data: {
          submissionId: submission.id,
          actorId: reviewer.id,
          event: approved ? "APPLICATION_APPROVED" : "APPLICATION_REJECTED",
          details: { reason: input.reason, decision: input.decision },
          ipAddress: getClientIp(request)
        }
      });
      await tx.adminAuditLog.create({
        data: {
          adminId: reviewer.id,
          key: `kyc_${input.decision.toLowerCase()}`,
          oldValue: { status: submission.status },
          newValue: { status: input.decision, submissionId: submission.id },
          ipAddress: getClientIp(request)
        }
      });
      return { id: submission.id, status: input.decision, retentionDeleteAt };
    }, { isolationLevel: "Serializable" });

    return Response.json({ submission: result });
  } catch (error) {
    return jsonError(error);
  }
}
