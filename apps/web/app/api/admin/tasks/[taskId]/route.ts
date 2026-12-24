import { Prisma } from "@prisma/client";
import { z } from "zod";
import { miningTaskRewardSchema, miningTaskTypes } from "@duys/shared";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { ApiError, getClientIp, jsonError, readJson } from "@/lib/api";
import { normalizeMiningTaskUrl } from "@/lib/mining-task";

const updateTaskSchema = z.object({
  title: z.string().trim().min(3).max(120).optional(),
  description: z.string().trim().min(3).max(1000).optional(),
  type: z.enum(miningTaskTypes).optional(),
  referenceUrl: z.string().trim().min(1).max(2048).optional(),
  rewardAmount: miningTaskRewardSchema.optional(),
  isOpen: z.boolean().optional()
}).refine((value) => Object.values(value).some((item) => item !== undefined), "Provide at least one task field to update.");

function auditTask(task: {
  id: string;
  title: string;
  description: string;
  type: string;
  referenceUrl: string;
  rewardAmount: Prisma.Decimal;
  isOpen: boolean;
}): Prisma.InputJsonValue {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    type: task.type,
    referenceUrl: task.referenceUrl,
    rewardAmount: task.rewardAmount.toFixed(8),
    isOpen: task.isOpen
  };
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ taskId: string }> }
) {
  try {
    const admin = await requireRole(request, ["SUPER_ADMIN"]);
    const { taskId } = await context.params;
    const parsedId = z.string().uuid().parse(taskId);
    const input = updateTaskSchema.parse(await readJson(request));

    const task = await prisma.$transaction(async (tx) => {
      const current = await tx.miningTask.findUnique({ where: { id: parsedId } });
      if (!current) throw new ApiError(404, "Task was not found", "task_not_found");

      const updated = await tx.miningTask.update({
        where: { id: parsedId },
        data: {
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.type !== undefined ? { type: input.type } : {}),
          ...(input.referenceUrl !== undefined
            ? { referenceUrl: normalizeMiningTaskUrl(input.referenceUrl) }
            : {}),
          ...(input.rewardAmount !== undefined
            ? { rewardAmount: new Prisma.Decimal(input.rewardAmount) }
            : {}),
          ...(input.isOpen !== undefined ? { isOpen: input.isOpen } : {})
        }
      });
      await tx.adminAuditLog.create({
        data: {
          adminId: admin.id,
          key: "mining_task_updated",
          oldValue: auditTask(current),
          newValue: auditTask(updated),
          ipAddress: getClientIp(request)
        }
      });
      return updated;
    }, { isolationLevel: "Serializable" });

    return Response.json({ task: { ...task, rewardAmount: task.rewardAmount.toFixed(8) } });
  } catch (error) {
    return jsonError(error);
  }
}
