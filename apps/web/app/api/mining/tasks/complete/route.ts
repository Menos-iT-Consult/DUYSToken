import { Prisma } from "@prisma/client";
import { miningTaskCompletionSchema } from "@duys/shared";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import {
  ApiError,
  jsonError,
  readJson,
  requiredConfigValue
} from "@/lib/api";
import { normalizeMiningTaskUrl } from "@/lib/mining-task";
import { lockRewardLedger, lockUser } from "@/lib/transactions";
import { assertRewardBudgetAvailable } from "@/lib/reward-budget";
import { getFreshSystemConfigValue } from "@/lib/system-config";

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    if (user.role === "SUPER_ADMIN") {
      throw new ApiError(403, "Super administrators cannot earn mining rewards", "admin_mining_disabled");
    }
    const input = miningTaskCompletionSchema.parse(await readJson(request));
    const submittedUrl = normalizeMiningTaskUrl(input.verificationUrl);
    const maintenanceMode = requiredConfigValue(
      { maintenance_mode: await getFreshSystemConfigValue("maintenance_mode") },
      "maintenance_mode",
      (value): value is boolean => typeof value === "boolean"
    );
    if (maintenanceMode) {
      throw new ApiError(503, "Mining rewards are temporarily unavailable", "maintenance_mode");
    }

    const result = await prisma.$transaction(async (tx) => {
      await lockRewardLedger(tx);
      await lockUser(tx, user.id);
      const account = await tx.user.findUniqueOrThrow({
        where: { id: user.id },
        select: { countryCode: true, kycStatus: true }
      });
      if (!account.countryCode) {
        throw new ApiError(409, "Complete onboarding before earning task rewards", "onboarding_required");
      }
      const task = await tx.miningTask.findUnique({ where: { id: input.taskId } });
      if (!task || !task.isOpen) {
        throw new ApiError(404, "This task is no longer available", "task_not_available");
      }
      if (submittedUrl !== task.referenceUrl) {
        throw new ApiError(400, "The submitted link does not match. Complete the task and submit its exact reference link.", "task_link_mismatch");
      }

      const prior = await tx.miningTaskCompletion.findUnique({
        where: { taskId_userId: { taskId: task.id, userId: user.id } }
      });
      if (prior) {
        return { completionId: prior.id, amount: prior.rewardAmount.toFixed(8), replay: true };
      }

      const rewardAmount = new Prisma.Decimal(task.rewardAmount);
      await assertRewardBudgetAvailable(tx, [rewardAmount]);
      const completion = await tx.miningTaskCompletion.create({
        data: {
          taskId: task.id,
          userId: user.id,
          submittedUrl,
          rewardAmount
        }
      });
      await tx.miningLog.create({
        data: {
          userId: user.id,
          type: "TASK_REWARD",
          amount: rewardAmount,
          epochSnapshot: 0,
          rateSnapshot: rewardAmount,
          idempotencyKey: `task-completion:${task.id}:${user.id}`
        }
      });
      await tx.user.update({
        where: { id: user.id },
        data: {
          ...(account.kycStatus === "APPROVED"
            ? { verifiedBalance: { increment: rewardAmount } }
            : { unverifiedBalance: { increment: rewardAmount } }),
          totalMined: { increment: rewardAmount }
        }
      });
      return {
        completionId: completion.id,
        amount: rewardAmount.toFixed(8),
        creditedTo: account.kycStatus === "APPROVED" ? "verified" : "unverified",
        replay: false
      };
    }, { isolationLevel: "Serializable" });

    return Response.json({
      completionId: result.completionId,
      rewardAmount: result.amount,
      creditedTo: "creditedTo" in result ? result.creditedTo : null,
      replay: result.replay
    }, { status: result.replay ? 200 : 201 });
  } catch (error) {
    return jsonError(error);
  }
}
