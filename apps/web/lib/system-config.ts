import { PrismaClient } from "@prisma/client";
import Redis from "ioredis";
import type { SystemConfig } from "@duys/shared";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

const redis = process.env.REDIS_URL
  ? new Redis(process.env.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false
    })
  : null;

const CACHE_KEY = "duys:system-config";

export async function getSystemConfig(): Promise<Partial<SystemConfig>> {
  if (redis) {
    try {
      const cached = await redis.get(CACHE_KEY);
      if (cached) return JSON.parse(cached) as Partial<SystemConfig>;
    } catch {
      // Continue with the database when Redis is unavailable.
    }
  }

  try {
    const rows = await prisma.systemConfig.findMany();
    const config = Object.fromEntries(
      rows.map((row) => [row.key, row.valueJson])
    ) as Partial<SystemConfig>;

    if (redis) {
      try {
        await redis.set(CACHE_KEY, JSON.stringify(config), "EX", 300);
      } catch {
        // The database remains the source of truth when caching is unavailable.
      }
    }
    return config;
  } catch {
    return {};
  }
}

export async function getFreshSystemConfigValue(key: string): Promise<unknown> {
  const row = await prisma.systemConfig.findUnique({
    where: { key },
    select: { valueJson: true }
  });
  return row?.valueJson;
}

export async function invalidateSystemConfigCache(): Promise<void> {
  if (!redis) return;
  try {
    await redis.del(CACHE_KEY);
  } catch {
    // Keep requests working if the optional cache is unavailable.
  }
}
