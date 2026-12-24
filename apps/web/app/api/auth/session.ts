import { signSessionToken } from "@/lib/auth";
import { ApiError, requiredConfigValue, isFiniteNumber } from "@/lib/api";
import { getSystemConfig } from "@/lib/system-config";

type SessionUser = {
  id: string;
  email: string;
  displayName: string | null;
  username?: string | null;
  countryCode?: string | null;
};

async function createSessionCredentials(user: SessionUser) {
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
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return {
    token,
    cookie: `duys_session=${token}; HttpOnly${secure}; SameSite=Lax; Path=/; Max-Age=${maxAge}`
  };
}

export async function createSessionResponse(
  user: SessionUser,
  status: number,
  includeNativeToken = false
) {
  const credentials = await createSessionCredentials(user);
  const response = Response.json({ user }, { status });
  if (includeNativeToken) {
    return Response.json({ user, sessionToken: credentials.token }, { status });
  }
  response.headers.append("Set-Cookie", credentials.cookie);
  return response;
}

export async function createSessionCookie(user: SessionUser): Promise<string> {
  return (await createSessionCredentials(user)).cookie;
}
