import { kycEvidenceCompleteSchema } from "@duys/shared";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, jsonError, readJson } from "@/lib/api";
import { inspectEvidence } from "@/lib/kyc-storage";

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    const input = kycEvidenceCompleteSchema.parse(await readJson(request));
    const evidence = await prisma.kycEvidence.findFirst({
      where: {
        id: input.evidenceId,
        submission: { userId: user.id, status: "NOT_STARTED" }
      },
      select: {
        id: true,
        objectKey: true,
        contentType: true,
        sizeBytes: true,
        checksumSha256: true,
        uploadStatus: true,
        type: true
      }
    });
    if (!evidence) {
      throw new ApiError(404, "Evidence upload was not found", "evidence_not_found");
    }
    if (evidence.uploadStatus === "UPLOADED") {
      return Response.json({ evidenceId: evidence.id, uploadStatus: evidence.uploadStatus });
    }

    const stored = await inspectEvidence(evidence.objectKey);
    if (stored.contentLength !== Number(evidence.sizeBytes) ||
        stored.contentType !== evidence.contentType ||
        stored.checksumSha256 !== evidence.checksumSha256.toLowerCase()) {
      throw new ApiError(400, "Uploaded image did not match its signed upload details", "evidence_mismatch");
    }

    await prisma.kycEvidence.update({
      where: { id: evidence.id },
      data: {
        uploadStatus: "UPLOADED",
        uploadedAt: new Date(),
        livenessVerified: evidence.type === "SELFIE"
      }
    });
    return Response.json({ evidenceId: evidence.id, uploadStatus: "UPLOADED" });
  } catch (error) {
    return jsonError(error);
  }
}
