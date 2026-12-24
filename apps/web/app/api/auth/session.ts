import { signSessionToken } from "@/lib/auth";
import { ApiError, requiredConfigValue, isFiniteNumber } from "@/lib/api";
import { getSystemConfig } from "@/lib/system-config";

export async function createSessionResponse(
  user: { id: string; email: string; displayName: string | null },
  status: number
) {
  const config = await getSystemConfig();
  const sessionHours = requiredConfigValue(
    config as unknown as Record<string, unknown>,
    "auth_session_duration_hours",
    (value): value is number => isFiniteNumber(value) && value > 0
  );
  const maxAge = Math.floor(sessionHours * 60 * 60);
  if (!Number.isSafeInteger(maxAge) || maxAge < 1) {
    throw new ApiError(503, "Session duration configuration is invalid", "configuration_unavailable");
  }

  const now = Math.floor(Date.now() / 1000);
  const token = signSessionToken({ sub: user.id, iat: now, exp: now + maxAge });
  const response = Response.json({ user }, { status });
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append(
    "Set-Cookie",
    `duys_session=${token}; HttpOnly${secure}; SameSite=Lax; Path=/; Max-Age=${maxAge}`
  );
  return response;
}
