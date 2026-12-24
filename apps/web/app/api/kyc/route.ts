import { kycSubmissionSchema } from "@duys/shared";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, getClientIp, jsonError, readJson, requiredConfigValue } from "@/lib/api";
import { getSystemConfig } from "@/lib/system-config";
import { requireKycEnabled } from "@/lib/kyc-access";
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
        select: {
          id: true,
          status: true,
          screeningStatus: true,
          consentAt: true,
          consentVersion: true,
          submittedAt: true,
          reviewedAt: true,
          evidence: {
            select: { type: true, uploadStatus: true, uploadedAt: true }
          }
        }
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
    await requireKycEnabled();
    const input = kycSubmissionSchema.parse(await readJson(request));
    const config = await getSystemConfig();
    const consentVersion = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "kyc_consent_version",
      (value): value is string => typeof value === "string" && value.trim().length > 0
    );
    const now = new Date();
    const submission = await prisma.$transaction(async (tx) => {
      await lockUser(tx, user.id);
      const account = await tx.user.findUniqueOrThrow({
        where: { id: user.id },
        select: { kycStatus: true, countryCode: true }
      });
      if (!account.countryCode) {
        throw new ApiError(409, "Complete account onboarding before KYC", "onboarding_required");
      }
      if (account.kycStatus === "APPROVED") {
        throw new ApiError(409, "KYC has already been approved", "kyc_already_approved");
      }
      if (account.kycStatus === "PENDING") {
        throw new ApiError(409, "A KYC application is already under review", "kyc_already_pending");
      }

      const existing = await tx.kycSubmission.findFirst({
        where: { userId: user.id, status: "NOT_STARTED" },
        orderBy: { submittedAt: "desc" }
      });
      const created = existing
        ? await tx.kycSubmission.update({
            where: { id: existing.id },
            data: {
              privacyAcceptedAt: now,
              consentAt: input.biometricConsent ? now : null,
              consentVersion,
              screeningStatus: input.biometricConsent ? "NOT_STARTED" : "MANUAL_REVIEW"
            }
          })
        : await tx.kycSubmission.create({
            data: {
              userId: user.id,
              status: "NOT_STARTED",
              screeningStatus: input.biometricConsent ? "NOT_STARTED" : "MANUAL_REVIEW",
              privacyAcceptedAt: now,
              consentAt: input.biometricConsent ? now : null,
              consentVersion
            }
          });
      await tx.kycAuditLog.create({
        data: {
          submissionId: created.id,
          actorId: user.id,
          event: input.biometricConsent ? "BIOMETRIC_CONSENT_GRANTED" : "BIOMETRIC_CONSENT_DECLINED",
          details: { consentVersion, privacyPolicyAccepted: true },
          ipAddress: getClientIp(request)
        }
      });
      return created;
    }, { isolationLevel: "Serializable" });

    return Response.json({
      submission: {
        id: submission.id,
        status: submission.status,
        screeningStatus: submission.screeningStatus,
        consentVersion: submission.consentVersion,
        submittedAt: submission.submittedAt
      }
    }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
