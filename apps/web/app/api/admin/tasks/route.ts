import { Prisma } from "@prisma/client";
import { z } from "zod";
import { miningTaskRewardSchema, miningTaskTypes } from "@duys/shared";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { ApiError, getClientIp, jsonError, readJson } from "@/lib/api";
import { normalizeMiningTaskUrl } from "@/lib/mining-task";

const createTaskSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(3).max(1000),
  type: z.enum(miningTaskTypes),
  referenceUrl: z.string().trim().min(1).max(2048),
  rewardAmount: miningTaskRewardSchema
});

export const dynamic = "force-dynamic";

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

export async function GET(request: Request) {
  try {
    await requireRole(request, ["SUPER_ADMIN"]);
    const tasks = await prisma.miningTask.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      include: { _count: { select: { completions: true } } }
    });
    return Response.json({
      tasks: tasks.map(({ _count, ...task }) => ({
        ...task,
        rewardAmount: task.rewardAmount.toFixed(8),
        completionCount: _count.completions
      }))
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireRole(request, ["SUPER_ADMIN"]);
    const input = createTaskSchema.parse(await readJson(request));
    const referenceUrl = normalizeMiningTaskUrl(input.referenceUrl);
    const rewardAmount = new Prisma.Decimal(input.rewardAmount);

    const task = await prisma.$transaction(async (tx) => {
      const created = await tx.miningTask.create({
        data: {
          title: input.title,
          description: input.description,
          type: input.type,
          referenceUrl,
          rewardAmount,
          createdById: admin.id
        }
      });
      await tx.adminAuditLog.create({
        data: {
          adminId: admin.id,
          key: "mining_task_created",
          oldValue: Prisma.JsonNull,
          newValue: auditTask(created),
          ipAddress: getClientIp(request)
        }
      });
      return created;
    }, { isolationLevel: "Serializable" });

    return Response.json({ task: { ...task, rewardAmount: task.rewardAmount.toFixed(8) } }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
