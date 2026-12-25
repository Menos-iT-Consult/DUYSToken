import { prisma } from "@/lib/prisma";
import { jsonError, requiredConfigValue, isFiniteNumber } from "@/lib/api";
import { getSystemConfig } from "@/lib/system-config";

export async function GET() {
  try {
    const config = await getSystemConfig();
    const values = config as unknown as Record<string, unknown>;
    const limit = requiredConfigValue(values, "leaderboard_top_n", (value): value is number =>
      isFiniteNumber(value) && Number.isInteger(value) && value > 0);
    const metric = requiredConfigValue(values, "country_ranking_metric", (value): value is string =>
      value === "TOTAL_MINED" || value === "AVERAGE_PER_USER");

    const [users, countryRows, globalTotals, activeUsers, growthUsers] = await Promise.all([
      prisma.user.findMany({
        where: { isBanned: false, role: { not: "SUPER_ADMIN" } },
        orderBy: [{ totalMined: "desc" }, { id: "asc" }],
        take: limit,
        select: { id: true, username: true, displayName: true, countryCode: true, profilePhotoKey: true, kycStatus: true, totalMined: true, verifiedBalance: true }
      }),
      prisma.user.groupBy({
        by: ["countryCode"],
        where: { isBanned: false, role: { not: "SUPER_ADMIN" }, countryCode: { not: null } },
        _sum: { totalMined: true },
        _avg: { totalMined: true },
        _count: { _all: true }
      }),
      prisma.user.aggregate({
        where: { isBanned: false, role: { not: "SUPER_ADMIN" } },
        _sum: { totalMined: true }
      }),
      prisma.user.count({ where: { isMining: true, sessionEndsAt: { gt: new Date() } } }),
      prisma.user.findMany({
        where: { createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
        select: { createdAt: true },
        orderBy: { createdAt: "asc" }
      })
    ]);

    const countries = countryRows
      .sort((left, right) => {
        const leftValue = metric === "TOTAL_MINED" ? left._sum.totalMined : left._avg.totalMined;
        const rightValue = metric === "TOTAL_MINED" ? right._sum.totalMined : right._avg.totalMined;
        const comparison = rightValue?.comparedTo(leftValue ?? 0) ?? (leftValue ? -1 : 0);
        return comparison || (left.countryCode ?? "").localeCompare(right.countryCode ?? "");
      })
      .slice(0, limit)
      .map((row, index) => ({
        rank: index + 1,
        countryCode: row.countryCode,
        totalMined: row._sum.totalMined?.toFixed(8) ?? "0",
        averageMinedPerUser: row._avg.totalMined?.toFixed(8) ?? "0",
        userCount: row._count._all
      }));
    const growth = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (6 - index));
      const next = new Date(date);
      next.setDate(next.getDate() + 1);
      return {
        date: date.toISOString().slice(0, 10),
        users: growthUsers.filter((entry) =>
          entry.createdAt >= date && entry.createdAt < next
        ).length
      };
    });

    return Response.json({
      individuals: users.map((entry, index) => ({
        rank: index + 1,
        id: entry.id,
        displayName: entry.username ?? entry.displayName ?? "Anonymous",
        countryCode: entry.countryCode,
        profilePhotoUrl: entry.profilePhotoKey ? `/api/profile/photo/${entry.id}` : null,
        kycStatus: entry.kycStatus,
        totalMined: entry.totalMined.toFixed(8),
        verifiedBalance: entry.verifiedBalance.toFixed(8)
      })),
      countries,
      activeUsers,
      globalMined: globalTotals._sum.totalMined?.toFixed(8) ?? "0",
      userGrowth: growth,
      countryRankingMetric: metric
    });
  } catch (error) {
    return jsonError(error);
  }
}
