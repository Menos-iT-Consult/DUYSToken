import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ApiError, jsonError, readJson } from "@/lib/api";
import { createSessionResponse } from "../session";

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(256)
});

export async function POST(request: Request) {
  try {
    const input = loginSchema.parse(await readJson(request));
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

    if (!user || !user.passwordHash || user.isBanned ||
        !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new ApiError(401, "Email or password is incorrect", "invalid_credentials");
    }
    if (user.role === "SUPER_ADMIN" || user.role === "OPS_MODERATOR") {
      throw new ApiError(403, "Administrator accounts must use the admin login", "admin_login_required");
    }

    return createSessionResponse(
      { id: user.id, email: user.email, displayName: user.displayName, username: user.username, countryCode: user.countryCode },
      200,
      request.headers.get("x-duys-client") === "mobile"
    );
  } catch (error) {
    return jsonError(error);
  }
}
