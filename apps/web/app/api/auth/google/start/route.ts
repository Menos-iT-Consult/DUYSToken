import { createHash, randomBytes } from "node:crypto";
import { ApiError, getApplicationOrigin, jsonError } from "@/lib/api";

const COOKIE_PATH = "/api/auth/google";
const COOKIE_NAMES = ["duys_google_state", "duys_google_nonce", "duys_google_verifier", "duys_google_next"];

function cookie(name: string, value: string) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${name}=${encodeURIComponent(value)}; HttpOnly${secure}; SameSite=Lax; Path=${COOKIE_PATH}; Max-Age=600`;
}

function safeNextPath(value: string | null) {
  return value?.startsWith("/") && !value.startsWith("//") ? value : "/dashboard";
}

export async function GET(request: Request) {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret) {
      throw new ApiError(503, "Google sign-in is not configured", "google_auth_unavailable");
    }

    const origin = getApplicationOrigin();
    const redirectUri = `${origin}/api/auth/google/callback`;
    const state = randomBytes(32).toString("base64url");
    const nonce = randomBytes(32).toString("base64url");
    const verifier = randomBytes(48).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    const authorizationUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    authorizationUrl.search = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state,
      nonce,
      code_challenge: challenge,
      code_challenge_method: "S256",
      prompt: "select_account"
    }).toString();

    const response = Response.redirect(authorizationUrl, 303);
    response.headers.append("Set-Cookie", cookie(COOKIE_NAMES[0], state));
    response.headers.append("Set-Cookie", cookie(COOKIE_NAMES[1], nonce));
    response.headers.append("Set-Cookie", cookie(COOKIE_NAMES[2], verifier));
    response.headers.append(
      "Set-Cookie",
      cookie(COOKIE_NAMES[3], safeNextPath(new URL(request.url).searchParams.get("next")))
    );
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return jsonError(error);
  }
}
