import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, jsonError, readJson } from "@/lib/api";

const completeSchema = z.object({
  submissionId: z.string().uuid(),
  nonce: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/),
  proof: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/)
});

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    const input = completeSchema.parse(await readJson(request));
    const submission = await prisma.kycSubmission.findFirst({
      where: { id: input.submissionId, userId: user.id, status: "NOT_STARTED" },
      select: { id: true, livenessNonce: true }
    });
    if (!submission?.livenessNonce) {
      throw new ApiError(409, "Start a liveness check before completing it", "liveness_not_started");
    }
    const expected = createHash("sha256").update(input.nonce).digest("hex");
    const actual = submission.livenessNonce;
    if (expected.length !== actual.length ||
        !timingSafeEqual(Buffer.from(expected), Buffer.from(actual))) {
      throw new ApiError(400, "Liveness challenge is invalid or expired", "liveness_invalid");
    }
    await prisma.kycSubmission.update({
      where: { id: submission.id },
      data: {
        livenessCompletedAt: new Date(),
        livenessProofHash: createHash("sha256").update(input.proof).digest("hex")
      }
    });
    return Response.json({ completed: true, proof: input.proof });
  } catch (error) {
    return jsonError(error);
  }
}
