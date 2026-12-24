import { randomBytes } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api";

type GoogleIdentity = {
  subject: string;
  email: string;
  displayName: string;
};

function googleClientIds() {
  return [
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_IOS_CLIENT_ID,
    process.env.GOOGLE_ANDROID_CLIENT_ID
  ].filter((value): value is string => Boolean(value?.trim()));
}

export async function verifyGoogleIdToken(idToken: string, nonce?: string): Promise<GoogleIdentity> {
  const audience = googleClientIds();
  if (audience.length === 0) {
    throw new ApiError(503, "Google sign-in is not configured", "google_auth_unavailable");
  }

  let payload;
  try {
    const ticket = await new OAuth2Client().verifyIdToken({ idToken, audience });
    payload = ticket.getPayload();
  } catch {
    throw new ApiError(401, "Google sign-in could not be verified", "invalid_google_token");
  }

  if (
    !payload?.sub ||
    !payload.email ||
    payload.email_verified !== true ||
    (nonce !== undefined && payload.nonce !== nonce)
  ) {
    throw new ApiError(401, "Google account details are incomplete or unverified", "invalid_google_identity");
  }

  return {
    subject: payload.sub,
    email: payload.email.toLowerCase(),
    displayName: payload.name?.trim() || payload.email.split("@")[0]
  };
}

export async function findOrCreateGoogleUser(identity: GoogleIdentity) {
  const user = await prisma.$transaction(async (tx) => {
    const bySubject = await tx.user.findFirst({
      where: { oauthProvider: "GOOGLE", oauthSubject: identity.subject }
    });
    if (bySubject) {
      if (bySubject.isBanned) {
        throw new ApiError(401, "This account cannot sign in", "invalid_credentials");
      }
      if (bySubject.role === "SUPER_ADMIN" || bySubject.role === "OPS_MODERATOR") {
        throw new ApiError(403, "Administrator accounts must use the admin login", "admin_login_required");
      }
      return bySubject;
    }

    const byEmail = await tx.user.findUnique({ where: { email: identity.email } });
    if (byEmail) {
      if (byEmail.role === "SUPER_ADMIN" || byEmail.role === "OPS_MODERATOR") {
        throw new ApiError(403, "Administrator accounts must use the admin login", "admin_login_required");
      }
      if (
        byEmail.isBanned ||
        (byEmail.oauthProvider !== null &&
          (byEmail.oauthProvider !== "GOOGLE" || byEmail.oauthSubject !== identity.subject))
      ) {
        throw new ApiError(409, "This email is already linked to a different sign-in method", "oauth_account_conflict");
      }
      return tx.user.update({
        where: { id: byEmail.id },
        data: { oauthProvider: "GOOGLE", oauthSubject: identity.subject },
        select: { id: true, email: true, username: true, displayName: true, countryCode: true, isBanned: true }
      });
    }

    return tx.user.create({
      data: {
        email: identity.email,
        displayName: identity.displayName,
        username: null,
        oauthProvider: "GOOGLE",
        oauthSubject: identity.subject,
        referralCode: randomBytes(8).toString("hex").toUpperCase()
      },
      select: { id: true, email: true, username: true, displayName: true, countryCode: true, isBanned: true }
    });
  }, { isolationLevel: "Serializable" });

  if (user.isBanned) {
    throw new ApiError(401, "This account cannot sign in", "invalid_credentials");
  }
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    username: user.username,
    countryCode: user.countryCode
  };
}

export function newGoogleOAuthNonce(): string {
  return randomBytes(32).toString("base64url");
}
