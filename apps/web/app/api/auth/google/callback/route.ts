import { OAuth2Client } from "google-auth-library";
import { cookies } from "next/headers";
import { ApiError, getApplicationOrigin, jsonError } from "@/lib/api";
import { createSessionCookie } from "../../session";
import { findOrCreateGoogleUser, verifyGoogleIdToken } from "@/lib/google-auth";

const COOKIE_PATH = "/api/auth/google";
const COOKIE_NAMES = ["duys_google_state", "duys_google_nonce", "duys_google_verifier", "duys_google_next", "duys_google_ref"];

function clearCookies(response: Response) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  for (const name of COOKIE_NAMES) {
    response.headers.append(
      "Set-Cookie",
      `${name}=; HttpOnly${secure}; SameSite=Lax; Path=${COOKIE_PATH}; Max-Age=0`
    );
  }
}

function errorRedirect(origin: string, reason: string) {
  const url = new URL("/auth", origin);
  url.searchParams.set("google_error", reason);
  const response = Response.redirect(url, 303);
  clearCookies(response);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

function safeNextPath(value: string | undefined) {
  return value?.startsWith("/") && !value.startsWith("//") ? value : "/dashboard";
}

export async function GET(request: Request) {
  let origin: string | undefined;
  try {
    origin = getApplicationOrigin();
    const url = new URL(request.url);
    if (url.searchParams.has("error")) return errorRedirect(origin, "cancelled");

    const cookieStore = await cookies();
    const expectedState = cookieStore.get(COOKIE_NAMES[0])?.value;
    const nonce = cookieStore.get(COOKIE_NAMES[1])?.value;
    const verifier = cookieStore.get(COOKIE_NAMES[2])?.value;
    const nextPath = safeNextPath(cookieStore.get(COOKIE_NAMES[3])?.value);
    const referralCode = cookieStore.get(COOKIE_NAMES[4])?.value?.trim();
    const state = url.searchParams.get("state");
    const code = url.searchParams.get("code");
    if (!expectedState || !state || state !== expectedState || !nonce || !verifier || !code) {
      return errorRedirect(origin, "invalid_state");
    }

    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret) {
      return errorRedirect(origin, "not_configured");
    }

    const redirectUri = `${origin}/api/auth/google/callback`;
    const oauthClient = new OAuth2Client(clientId, clientSecret, redirectUri);
    const { tokens } = await oauthClient.getToken({
      code,
      codeVerifier: verifier,
      redirect_uri: redirectUri
    });
    if (!tokens.id_token) return errorRedirect(origin, "invalid_identity");

    const identity = await verifyGoogleIdToken(tokens.id_token, nonce);
    const user = await findOrCreateGoogleUser(identity);
    const destination = user.countryCode
      ? nextPath
      : `/auth?google_setup=1&next=${encodeURIComponent(nextPath)}${referralCode ? `&ref=${encodeURIComponent(referralCode)}` : ""}`;
    const response = Response.redirect(new URL(destination, origin), 303);
    response.headers.append("Set-Cookie", await createSessionCookie(user));
    clearCookies(response);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    if (error instanceof ApiError && origin) return errorRedirect(origin, error.code);
    return jsonError(error);
  }
}
