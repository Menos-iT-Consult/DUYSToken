import { kycSubmissionSchema } from "@duys/shared";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, jsonError, readJson } from "@/lib/api";
import { lockUser } from "@/lib/transactions";

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    const [account, submissions] = await Promise.all([
      prisma.user.findUniqueOrThrow({
        where: { id: user.id },
        select: { kycStatus: true }
      }),
      prisma.kycSubmission.findMany({
        where: { userId: user.id },
        orderBy: { submittedAt: "desc" },
        select: { id: true, status: true, notes: true, submittedAt: true, reviewedAt: true }
      })
    ]);
    return Response.json({ status: account.kycStatus, submissions });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    const input = kycSubmissionSchema.parse(await readJson(request));
    const submission = await prisma.$transaction(async (tx) => {
      await lockUser(tx, user.id);
      const account = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
      if (account.kycStatus === "APPROVED") {
        throw new ApiError(409, "KYC has already been approved", "kyc_already_approved");
      }
      const existing = await tx.kycSubmission.findFirst({
        where: { userId: user.id, providerRef: input.providerRef },
        orderBy: { submittedAt: "desc" }
      });
      if (existing) return existing;
      const result = await tx.kycSubmission.create({
        data: { userId: user.id, providerRef: input.providerRef, status: "PENDING" }
      });
      await tx.user.update({ where: { id: user.id }, data: { kycStatus: "PENDING" } });
      return result;
    }, { isolationLevel: "Serializable" });
    return Response.json({ submission }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
