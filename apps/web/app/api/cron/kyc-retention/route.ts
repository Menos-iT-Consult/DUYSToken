import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { ApiError, jsonError, requiredConfigValue, isFiniteNumber } from "@/lib/api";
import { getSystemConfig } from "@/lib/system-config";
import { deleteEvidenceObject } from "@/lib/kyc-storage";

function isAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!secret) throw new ApiError(503, "Retention job is not configured", "cron_unavailable");
  const expectedBuffer = Buffer.from(secret);
  const providedBuffer = Buffer.from(provided);
  return expectedBuffer.length === providedBuffer.length &&
    timingSafeEqual(expectedBuffer, providedBuffer);
}

export async function GET(request: Request) {
  try {
    if (!isAuthorized(request)) {
      throw new ApiError(401, "Unauthorized", "unauthorized");
    }

    const config = await getSystemConfig();
    const batchSize = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "kyc_retention_batch_size",
      (value): value is number => isFiniteNumber(value) && Number.isInteger(value) && value > 0
    );
    const expired = await prisma.kycSubmission.findMany({
      where: {
        status: { in: ["APPROVED", "REJECTED"] },
        retentionDeleteAt: { lte: new Date() },
        evidenceDeletedAt: null
      },
      orderBy: { retentionDeleteAt: "asc" },
      take: batchSize,
      select: {
        id: true,
        evidence: { where: { deletedAt: null }, select: { id: true, objectKey: true } }
      }
    });

    const failed: string[] = [];
    let deletedCases = 0;
    for (const submission of expired) {
      try {
        for (const evidence of submission.evidence) {
          await deleteEvidenceObject(evidence.objectKey);
        }
        await prisma.$transaction(async (tx) => {
          await tx.kycEvidence.deleteMany({ where: { submissionId: submission.id } });
          await tx.kycFaceTemplate.deleteMany({ where: { submissionId: submission.id } });
          await tx.kycSubmission.update({
            where: { id: submission.id },
            data: { evidenceDeletedAt: new Date() }
          });
          await tx.kycAuditLog.create({
            data: {
              submissionId: submission.id,
              actorType: "SYSTEM",
              event: "RETENTION_EVIDENCE_DELETED",
              details: { evidenceCount: submission.evidence.length },
              ipAddress: "system"
            }
          });
        });
        deletedCases += 1;
      } catch (error) {
        console.error("KYC retention deletion failed", { submissionId: submission.id, error });
        failed.push(submission.id);
      }
    }

    return Response.json({
      processed: expired.length,
      deletedCases,
      failedCases: failed
    }, { status: failed.length ? 500 : 200 });
  } catch (error) {
    return jsonError(error);
  }
}
