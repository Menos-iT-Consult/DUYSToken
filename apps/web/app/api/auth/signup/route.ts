import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ApiError, jsonError, readJson } from "@/lib/api";
import { createSessionResponse } from "../session";

const signupSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(256)
});

export async function POST(request: Request) {
  try {
    const input = signupSchema.parse(await readJson(request));
    const email = input.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) throw new ApiError(409, "An account with this email already exists", "email_in_use");

    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        referralCode: randomBytes(8).toString("hex").toUpperCase()
      },
      select: { id: true, email: true, displayName: true }
    });

    return createSessionResponse(user, 201, request.headers.get("x-duys-client") === "mobile");
  } catch (error) {
    return jsonError(error);
  }
}
