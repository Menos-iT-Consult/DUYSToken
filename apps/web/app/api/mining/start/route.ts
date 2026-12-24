import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, jsonError, readJson, requiredConfigValue, isFiniteNumber } from "@/lib/api";
import { getSystemConfig } from "@/lib/system-config";
import { lockUser } from "@/lib/transactions";
import { miningIdempotencySchema } from "@duys/shared";

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    if (user.role === "SUPER_ADMIN") {
      throw new ApiError(403, "Super administrators cannot run mining sessions", "admin_mining_disabled");
    }
    const { idempotencyKey } = miningIdempotencySchema.parse(await readJson(request));
    const config = await getSystemConfig();
    const durationHours = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "session_duration_hours",
      (value): value is number => isFiniteNumber(value) && value > 0
    );
    const maintenanceMode = requiredConfigValue(
      config as unknown as Record<string, unknown>,
      "maintenance_mode",
      (value): value is boolean => typeof value === "boolean"
    );
    if (maintenanceMode) {
      throw new ApiError(503, "Mining is temporarily unavailable", "maintenance_mode");
    }

    const now = new Date();
    const result = await prisma.$transaction(async (tx) => {
      await lockUser(tx, user.id);
      const current = await tx.user.findUniqueOrThrow({
        where: { id: user.id },
        select: {
          countryCode: true,
          isMining: true,
          miningStartIdempotencyKey: true,
          miningSessionId: true,
          sessionStartedAt: true,
          sessionEndsAt: true
        }
      });
      if (!current.countryCode) {
        throw new ApiError(409, "Complete onboarding before starting a session", "onboarding_required");
      }
      if (!current.isMining && current.miningStartIdempotencyKey === idempotencyKey) {
        return {
          miningSessionId: null,
          sessionStartedAt: null,
          sessionEndsAt: null,
          replay: true,
          completed: true
        };
      }
      if (current.isMining) {
        if (current.miningStartIdempotencyKey === idempotencyKey) {
          return {
            miningSessionId: current.miningSessionId,
            sessionStartedAt: current.sessionStartedAt,
            sessionEndsAt: current.sessionEndsAt,
            replay: true,
            completed: false
          };
        }
        throw new ApiError(409, "The current mining session must be claimed first", "session_exists");
      }
      const sessionId = randomUUID();
      const endsAt = new Date(now.getTime() + durationHours * 60 * 60 * 1000);
      return tx.user.update({
        where: { id: user.id },
        data: {
          isMining: true,
          miningSessionId: sessionId,
          miningStartIdempotencyKey: idempotencyKey,
          sessionStartedAt: now,
          sessionEndsAt: endsAt,
          adsWatchedInSession: 0
        },
        select: { miningSessionId: true, sessionStartedAt: true, sessionEndsAt: true }
      });
    }, { isolationLevel: "Serializable" });
    const replay = "replay" in result && result.replay;
    return Response.json({
      session: result,
      replay,
      completed: "completed" in result && result.completed
    }, { status: replay ? 200 : 201 });
  } catch (error) {
    return jsonError(error);
  }
}
