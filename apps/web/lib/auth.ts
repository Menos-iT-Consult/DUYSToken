import { createHmac, timingSafeEqual } from "node:crypto";
import type { UserRole } from "@prisma/client";
import { z } from "zod";
import { prisma } from "./prisma";
import { ApiError } from "./api";

export type AuthenticatedUser = {
  id: string;
  role: UserRole;
  email: string;
};

type JwtPayload = {
  sub?: unknown;
  exp?: unknown;
  iat?: unknown;
};

function decodeBase64Url(value: string): Buffer {
  return Buffer.from(value, "base64url");
}

function safeEqual(left: Buffer, right: Buffer): boolean {
  return left.length === right.length && timingSafeEqual(left, right);
}

export function signSessionToken(payload: JwtPayload, secret = process.env.NEXTAUTH_SECRET): string {
  if (!secret) throw new Error("NEXTAUTH_SECRET is required");
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const unsigned = `${header}.${body}`;
  const signature = createHmac("sha256", secret).update(unsigned).digest("base64url");
  return `${unsigned}.${signature}`;
}

export async function getSessionUser(token: string): Promise<AuthenticatedUser | null> {
  const payload = verifySessionToken(token);
  if (!payload || typeof payload.sub !== "string" || !z.string().uuid().safeParse(payload.sub).success) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, email: true, role: true, isBanned: true }
  });
  if (!user || user.isBanned) return null;
  return { id: user.id, email: user.email, role: user.role };
}

function verifySessionToken(token: string): JwtPayload | null {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new ApiError(503, "Session authentication is not configured", "auth_unavailable");
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  try {
    const header = JSON.parse(decodeBase64Url(parts[0]).toString("utf8")) as { alg?: string };
    if (header.alg !== "HS256") return null;
    const expected = createHmac("sha256", secret).update(`${parts[0]}.${parts[1]}`).digest();
    if (!safeEqual(expected, decodeBase64Url(parts[2]))) return null;
    const payload = JSON.parse(decodeBase64Url(parts[1]).toString("utf8")) as JwtPayload;
    if (
      typeof payload.sub !== "string" ||
      typeof payload.exp !== "number" ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function requireUser(request: Request): Promise<AuthenticatedUser> {
  const authorization = request.headers.get("authorization");
  const bearer = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  const token = bearer ?? request.headers.get("cookie")
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("duys_session="))
    ?.slice("duys_session=".length);
  if (!token) throw new ApiError(401, "Authentication is required", "unauthenticated");

  const user = token ? await getSessionUser(token) : null;
  if (!user) {
    throw new ApiError(401, "Session is invalid or expired", "invalid_session");
  }
  return user;
}

export async function requireRole(
  request: Request,
  allowedRoles: readonly UserRole[]
): Promise<AuthenticatedUser> {
  const user = await requireUser(request);
  if (!allowedRoles.includes(user.role)) {
    throw new ApiError(403, "You do not have permission to perform this action", "forbidden");
  }
  return user;
}
