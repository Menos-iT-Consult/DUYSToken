import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { jsonError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    const tasks = await prisma.miningTask.findMany({
      where: { isOpen: true },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }]
    });
    const completions = tasks.length > 0
      ? await prisma.miningTaskCompletion.findMany({
          where: { userId: user.id, taskId: { in: tasks.map((task) => task.id) } },
          select: { taskId: true, createdAt: true, rewardAmount: true }
        })
      : [];
    const completionByTaskId = new Map(completions.map((completion) => [completion.taskId, completion]));

    return Response.json({
      tasks: tasks.map((task) => {
        const completion = completionByTaskId.get(task.id);
        return {
          id: task.id,
          title: task.title,
          description: task.description,
          type: task.type,
          referenceUrl: task.referenceUrl,
          rewardAmount: task.rewardAmount.toFixed(8),
          completed: Boolean(completion),
          completedAt: completion?.createdAt ?? null
        };
      })
    });
  } catch (error) {
    return jsonError(error);
  }
}
