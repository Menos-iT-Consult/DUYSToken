import { randomUUID } from "node:crypto";
import { kycEvidenceUploadSchema } from "@duys/shared";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, jsonError, readJson, requiredConfigValue, isFiniteNumber } from "@/lib/api";
import { getSystemConfig } from "@/lib/system-config";
import { requireKycEnabled } from "@/lib/kyc-access";
import { createEvidenceUploadUrl } from "@/lib/kyc-storage";

const extensionByType = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp"
} as const;

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    await requireKycEnabled();
    const input = kycEvidenceUploadSchema.parse(await readJson(request));
    const config = await getSystemConfig();
    const maxImageBytes = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "kyc_max_image_bytes",
      (value): value is number => isFiniteNumber(value) && Number.isInteger(value) && value > 0
    );
    const expirySeconds = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "kyc_upload_url_expiry_seconds",
      (value): value is number => isFiniteNumber(value) && Number.isInteger(value) && value > 0
    );
    if (input.sizeBytes > maxImageBytes) {
      throw new ApiError(413, "This image exceeds the configured upload limit", "evidence_too_large");
    }

    const submission = await prisma.kycSubmission.findFirst({
      where: { id: input.submissionId, userId: user.id, status: "NOT_STARTED" },
      select: { id: true, privacyAcceptedAt: true }
    });
    if (!submission?.privacyAcceptedAt) {
      throw new ApiError(404, "An active KYC application was not found", "kyc_submission_not_found");
    }

    const previous = await prisma.kycEvidence.findUnique({
      where: {
        submissionId_type: { submissionId: submission.id, type: input.type }
      }
    });
    if (previous?.uploadStatus === "UPLOADED") {
      throw new ApiError(409, "This evidence has already been uploaded", "evidence_already_uploaded");
    }

    const evidenceId = previous?.id ?? randomUUID();
    const objectKey = previous?.objectKey ??
      `kyc/${user.id}/${submission.id}/${randomUUID()}.${extensionByType[input.contentType]}`;
    const evidence = previous
      ? await prisma.kycEvidence.update({
          where: { id: previous.id },
          data: {
            objectKey,
            contentType: input.contentType,
            sizeBytes: BigInt(input.sizeBytes),
            checksumSha256: input.checksumSha256.toLowerCase(),
            uploadStatus: "PENDING"
          }
        })
      : await prisma.kycEvidence.create({
          data: {
            id: evidenceId,
            submissionId: submission.id,
            type: input.type,
            objectKey,
            contentType: input.contentType,
            sizeBytes: BigInt(input.sizeBytes),
            checksumSha256: input.checksumSha256.toLowerCase()
          }
        });

    const uploadUrl = await createEvidenceUploadUrl({
      key: evidence.objectKey,
      contentType: evidence.contentType,
      contentLength: input.sizeBytes,
      checksumSha256: evidence.checksumSha256,
      expiresIn: expirySeconds
    });
    return Response.json({
      evidenceId: evidence.id,
      uploadUrl,
      requiredHeaders: {
        "Content-Type": evidence.contentType,
        "x-amz-meta-sha256": evidence.checksumSha256
      }
    }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
