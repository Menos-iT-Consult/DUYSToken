import { ISO_COUNTRIES, isoCountryCodeSchema } from "@duys/shared";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, jsonError, readJson, requiredConfigValue } from "@/lib/api";
import { getSystemConfig } from "@/lib/system-config";
import { lockUser } from "@/lib/transactions";

export async function PATCH(request: Request) {
  try {
    const user = await requireUser(request);
    const body = await readJson(request);
    const countryCode = isoCountryCodeSchema.parse(
      typeof body === "object" && body !== null && "countryCode" in body
        ? body.countryCode
        : undefined
    );
    if (!ISO_COUNTRIES.some((country) => country.code === countryCode)) {
      throw new ApiError(400, "Country is not supported", "unsupported_country");
    }
    const config = await getSystemConfig();
    const policy = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "country_lock_policy",
      (value): value is string =>
        value === "LOCK_AFTER_ONBOARDING" || value === "LOCK_AFTER_KYC" || value === "ADMIN_ONLY"
    );
    const result = await prisma.$transaction(async (tx) => {
      await lockUser(tx, user.id);
      const current = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
      if (policy === "ADMIN_ONLY" || current.countryLockedAt ||
          (policy === "LOCK_AFTER_KYC" && current.kycStatus === "APPROVED")) {
        throw new ApiError(409, "Country changes are locked", "country_locked");
      }
      return tx.user.update({
        where: { id: user.id },
        data: {
          countryCode,
          countryLockedAt: policy === "LOCK_AFTER_ONBOARDING" ? new Date() : null
        },
        select: { countryCode: true, countryLockedAt: true }
      });
    });
    return Response.json({ country: result });
  } catch (error) {
    return jsonError(error);
  }
}
