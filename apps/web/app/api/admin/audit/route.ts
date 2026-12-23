import { requireRole } from "@/lib/auth";
import { jsonError } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    await requireRole(request, ["OPS_MODERATOR", "SUPER_ADMIN"]);
    const url = new URL(request.url);
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 50, 1), 100);
    const cursor = url.searchParams.get("cursor");
    const rows = await prisma.adminAuditLog.findMany({
      take: limit + 1,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      include: { admin: { select: { id: true, email: true, displayName: true } } }
    });
    const hasMore = rows.length > limit;
    const items = rows.slice(0, limit);
    return Response.json({
      items,
      nextCursor: hasMore ? items[items.length - 1]?.id ?? null : null
    });
  } catch (error) {
    return jsonError(error);
  }
}
