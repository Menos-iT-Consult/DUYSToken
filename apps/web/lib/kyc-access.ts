import { ApiError, requiredConfigValue } from "@/lib/api";
import { getFreshSystemConfigValue } from "@/lib/system-config";

export async function requireKycEnabled(): Promise<void> {
  const enabled = requiredConfigValue(
    { kyc_enabled: await getFreshSystemConfigValue("kyc_enabled") },
    "kyc_enabled",
    (value): value is boolean => typeof value === "boolean"
  );
  if (!enabled) {
    throw new ApiError(503, "KYC applications are temporarily unavailable", "kyc_disabled");
  }
}
