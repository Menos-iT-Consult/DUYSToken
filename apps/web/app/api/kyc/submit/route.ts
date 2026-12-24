import { after } from "next/server";
import { kycSubmitSchema } from "@duys/shared";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, getClientIp, jsonError, readJson } from "@/lib/api";
import { requireKycEnabled } from "@/lib/kyc-access";
import { lockUser } from "@/lib/transactions";
import { screenKycSubmission } from "@/lib/kyc-screening";

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    await requireKycEnabled();
    const input = kycSubmitSchema.parse(await readJson(request));
    const result = await prisma.$transaction(async (tx) => {
      await lockUser(tx, user.id);
      const submission = await tx.kycSubmission.findFirst({
        where: { id: input.submissionId, userId: user.id },
        include: { evidence: true }
      });
      if (!submission) throw new ApiError(404, "KYC application was not found", "kyc_submission_not_found");
      if (submission.status !== "NOT_STARTED") {
        if (submission.status === "PENDING") return submission;
        throw new ApiError(409, "This KYC application is no longer editable", "kyc_submission_closed");
      }

      const uploadedTypes = new Set(
        submission.evidence
          .filter((evidence) => evidence.uploadStatus === "UPLOADED")
          .filter((evidence) => evidence.type !== "SELFIE" || evidence.livenessVerified)
          .map((item) => item.type)
      );
      if (!uploadedTypes.has("ID_FRONT") || !uploadedTypes.has("SELFIE")) {
        throw new ApiError(400, "Upload a clear photo ID and selfie before submitting", "evidence_incomplete");
      }
      const screeningStatus = submission.consentAt ? "QUEUED" : "MANUAL_REVIEW";
      const updated = await tx.kycSubmission.update({
        where: { id: submission.id },
        data: { status: "PENDING", screeningStatus, submittedAt: new Date() }
      });
      await tx.user.update({ where: { id: user.id }, data: { kycStatus: "PENDING" } });
      await tx.kycAuditLog.create({
        data: {
          submissionId: submission.id,
          actorId: user.id,
          event: "APPLICATION_SUBMITTED",
          details: { evidenceTypes: [...uploadedTypes], biometricConsent: Boolean(submission.consentAt) },
          ipAddress: getClientIp(request)
        }
      });
      return updated;
    }, { isolationLevel: "Serializable" });
    if (result.status === "PENDING" && result.screeningStatus === "QUEUED") {
      after(async () => screenKycSubmission(result.id));
    }
    return Response.json({
      submission: { id: result.id, status: result.status, screeningStatus: result.screeningStatus }
    });
  } catch (error) {
    return jsonError(error);
  }
}
