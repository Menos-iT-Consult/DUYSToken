import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { getClientIp, jsonError, requiredConfigValue, isFiniteNumber } from "@/lib/api";
import { getSystemConfig } from "@/lib/system-config";
import { createEvidenceReadUrl } from "@/lib/kyc-storage";

const paramsSchema = z.object({ evidenceId: z.string().uuid() });

export async function GET(
  request: Request,
  context: { params: Promise<{ evidenceId: string }> }
) {
  try {
    const reviewer = await requireRole(request, ["OPS_MODERATOR", "SUPER_ADMIN"]);
    const { evidenceId } = paramsSchema.parse(await context.params);
    const evidence = await prisma.kycEvidence.findFirst({
      where: {
        id: evidenceId,
        uploadStatus: "UPLOADED",
        deletedAt: null,
        submission: { status: { in: ["PENDING", "APPROVED", "REJECTED"] } }
      },
      select: { id: true, objectKey: true, contentType: true, submissionId: true }
    });
    if (!evidence) {
      return Response.json({
        error: { code: "evidence_unavailable", message: "Evidence is unavailable or no longer retained" }
      }, { status: 404 });
    }

    const config = await getSystemConfig();
    const expiry = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "kyc_upload_url_expiry_seconds",
      (value): value is number => isFiniteNumber(value) && Number.isInteger(value) && value > 0
    );
    const url = await createEvidenceReadUrl(evidence.objectKey, expiry);
    await prisma.kycAuditLog.create({
      data: {
        submissionId: evidence.submissionId,
        actorId: reviewer.id,
        event: "EVIDENCE_ACCESSED",
        details: { evidenceId: evidence.id },
        ipAddress: getClientIp(request)
      }
    });
    return Response.json({ url, contentType: evidence.contentType, expiresInSeconds: expiry });
  } catch (error) {
    return jsonError(error);
  }
}
