import { requireRole } from "@/lib/auth";
import { jsonError } from "@/lib/api";

const environmentKeys = [
  "DATABASE_URL",
  "REDIS_URL",
  "NEXTAUTH_URL",
  "NEXTAUTH_SECRET",
  "APP_BASE_URL",
  "SUPER_ADMIN_EMAIL",
  "SUPER_ADMIN_PASSWORD",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_IOS_CLIENT_ID",
  "GOOGLE_ANDROID_CLIENT_ID",
  "BSC_RPC_URL",
  "BSC_CHAIN_ID",
  "CLAIM_SIGNER_PRIVATE_KEY",
  "CLAIM_SIGNER_ADDRESS",
  "TREASURY_ADDRESS",
  "DUYS_TOKEN_ADDRESS",
  "DUYS_CLAIM_ADDRESS",
  "AD_PROVIDER_WEBHOOK_SECRET",
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET_NAME",
  "KYC_YUNET_MODEL_KEY",
  "KYC_SFACE_MODEL_KEY",
  "KYC_ENCRYPTION_KEY",
  "KYC_ENCRYPTION_KEY_VERSION",
  "CRON_SECRET"
] as const;

export async function GET(request: Request) {
  try {
    await requireRole(request, ["SUPER_ADMIN"]);
    return Response.json({
      variables: environmentKeys.map((name) => ({
        name,
        configured: Boolean(process.env[name]?.trim())
      }))
    });
  } catch (error) {
    return jsonError(error);
  }
}
