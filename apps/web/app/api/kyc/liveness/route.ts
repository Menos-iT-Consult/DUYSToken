import { randomBytes, createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, jsonError, readJson } from "@/lib/api";
import { z } from "zod";

const startSchema = z.object({ submissionId: z.string().uuid() });

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    const input = startSchema.parse(await readJson(request));
    const submission = await prisma.kycSubmission.findFirst({
      where: { id: input.submissionId, userId: user.id, status: "NOT_STARTED" },
      select: { id: true }
    });
    if (!submission) throw new ApiError(404, "Active KYC application was not found", "kyc_submission_not_found");

    const nonce = randomBytes(24).toString("base64url");
    const nonceHash = createHash("sha256").update(nonce).digest("hex");
    await prisma.kycSubmission.update({
      where: { id: submission.id },
      data: { livenessNonce: nonceHash, livenessCompletedAt: null }
    });
    return Response.json({
      nonce,
      instructions: ["Look straight at the camera", "Slowly turn left", "Turn right", "Blink twice"]
    });
  } catch (error) {
    return jsonError(error);
  }
}
