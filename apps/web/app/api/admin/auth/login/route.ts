import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ApiError, jsonError, readJson } from "@/lib/api";
import { createSessionResponse } from "../../../auth/session";

const adminLoginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(256)
});

export async function POST(request: Request) {
  try {
    const input = adminLoginSchema.parse(await readJson(request));
    const user = await prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
      select: {
        id: true,
        email: true,
        displayName: true,
        username: true,
        countryCode: true,
        passwordHash: true,
        role: true,
        isBanned: true
      }
    });
    if (
      !user ||
      !user.passwordHash ||
      user.isBanned ||
      (user.role !== "SUPER_ADMIN" && user.role !== "OPS_MODERATOR") ||
      !(await bcrypt.compare(input.password, user.passwordHash))
    ) {
      throw new ApiError(401, "Administrator credentials are invalid", "invalid_admin_credentials");
    }
    return createSessionResponse(
      { id: user.id, email: user.email, displayName: user.displayName, username: user.username, countryCode: user.countryCode },
      200,
      false
    );
  } catch (error) {
    return jsonError(error);
  }
}
