import { Prisma } from "@prisma/client";
import {
  SYSTEM_CONFIG_KEYS,
  SYSTEM_CONFIG_VALUE_TYPES,
  systemConfigValueSchemas
} from "@duys/shared";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { ApiError, getClientIp, jsonError, readJson } from "@/lib/api";
import { invalidateSystemConfigCache } from "@/lib/system-config";
import { lockRewardLedger } from "@/lib/transactions";

const TOKEN_MAX_SUPPLY = 1_000_000_000;

const createConfigSchema = z.object({
  key: z.enum(SYSTEM_CONFIG_KEYS),
  value: z.unknown(),
  category: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(500)
});

const updateConfigSchema = z.object({
  key: z.enum(SYSTEM_CONFIG_KEYS),
  value: z.unknown()
});

function configValue(
  key: (typeof SYSTEM_CONFIG_KEYS)[number],
  value: unknown
): Prisma.InputJsonValue | typeof Prisma.JsonNull {
  const parsed = systemConfigValueSchemas[key].safeParse(value);
  if (!parsed.success) throw new ApiError(400, `Value for '${key}' has an invalid type or range`, "invalid_config_value");
  return parsed.data === null ? Prisma.JsonNull : parsed.data as Prisma.InputJsonValue;
}

function auditValue(value: Prisma.JsonValue): Prisma.InputJsonValue | typeof Prisma.JsonNull {
  return value === null ? Prisma.JsonNull : value as Prisma.InputJsonValue;
}

function communityAllocationShare(value: unknown): number | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const share = Reflect.get(value, "community_rewards");
  return typeof share === "number" && Number.isFinite(share) ? share : null;
}

async function assertCommunityCapFitsAllocation(
  transaction: Prisma.TransactionClient,
  allocationOverride?: unknown,
  rewardCapOverride?: unknown
): Promise<void> {
  const [allocationRow, rewardCapRow] = await Promise.all([
    transaction.systemConfig.findUnique({ where: { key: "tokenomics_allocation_percentages" } }),
    transaction.systemConfig.findUnique({ where: { key: "community_reward_cap_duys" } })
  ]);
  const allocation = communityAllocationShare(
    allocationOverride ?? allocationRow?.valueJson
  );
  const rewardCap = rewardCapOverride ?? rewardCapRow?.valueJson;
  if (
    allocation === null ||
    typeof rewardCap !== "number" ||
    rewardCap > TOKEN_MAX_SUPPLY * allocation / 100
  ) {
    throw new ApiError(
      400,
      "The community reward cap cannot exceed the configured community allocation.",
      "community_cap_exceeds_allocation"
    );
  }
}

export async function GET(request: Request) {
  try {
    await requireRole(request, ["ANALYST", "OPS_MODERATOR", "SUPER_ADMIN"]);
    const rows = await prisma.systemConfig.findMany({
      where: { key: { in: [...SYSTEM_CONFIG_KEYS] } },
      orderBy: [{ category: "asc" }, { key: "asc" }]
    });
    return Response.json({ configs: rows });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireRole(request, ["SUPER_ADMIN"]);
    const input = createConfigSchema.parse(await readJson(request));
    const valueJson = configValue(input.key, input.value);
    const row = await prisma.$transaction(async (tx) => {
      if (
        input.key === "community_reward_cap_duys" ||
        input.key === "claim_budget_cap_duys" ||
        input.key === "tokenomics_allocation_percentages"
      ) {
        await lockRewardLedger(tx);
      }
      if (input.key === "community_reward_cap_duys" || input.key === "tokenomics_allocation_percentages") {
        await assertCommunityCapFitsAllocation(
          tx,
          input.key === "tokenomics_allocation_percentages" ? input.value : undefined,
          input.key === "community_reward_cap_duys" ? input.value : undefined
        );
      }
      if (await tx.systemConfig.findUnique({ where: { key: input.key } })) {
        throw new ApiError(409, "Configuration key already exists", "config_exists");
      }
      const created = await tx.systemConfig.create({
        data: {
          key: input.key,
          valueJson,
          valueType: SYSTEM_CONFIG_VALUE_TYPES[input.key],
          category: input.category,
          description: input.description,
          updatedBy: admin.id
        }
      });
      await tx.adminAuditLog.create({
        data: {
          adminId: admin.id,
          key: input.key,
          oldValue: Prisma.JsonNull,
          newValue: valueJson,
          ipAddress: getClientIp(request)
        }
      });
      return created;
    }, { isolationLevel: "Serializable" });
    await invalidateSystemConfigCache();
    return Response.json({ config: row }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireRole(request, ["SUPER_ADMIN"]);
    const input = updateConfigSchema.parse(await readJson(request));
    const valueJson = configValue(input.key, input.value);
    const row = await prisma.$transaction(async (tx) => {
      if (
        input.key === "community_reward_cap_duys" ||
        input.key === "claim_budget_cap_duys" ||
        input.key === "tokenomics_allocation_percentages"
      ) {
        await lockRewardLedger(tx);
      }
      if (
        input.key === "community_reward_cap_duys" ||
        input.key === "tokenomics_allocation_percentages"
      ) {
        await assertCommunityCapFitsAllocation(
          tx,
          input.key === "tokenomics_allocation_percentages" ? input.value : undefined,
          input.key === "community_reward_cap_duys" ? input.value : undefined
        );
      }
      const prior = await tx.systemConfig.findUnique({ where: { key: input.key } });
      if (!prior) throw new ApiError(404, "Configuration key was not found", "config_not_found");
      const updated = await tx.systemConfig.update({
        where: { key: input.key },
        data: { valueJson, updatedBy: admin.id }
      });
      await tx.adminAuditLog.create({
        data: {
          adminId: admin.id,
          key: input.key,
          oldValue: auditValue(prior.valueJson),
          newValue: valueJson,
          ipAddress: getClientIp(request)
        }
      });
      return updated;
    }, { isolationLevel: "Serializable" });
    await invalidateSystemConfigCache();
    return Response.json({ config: row });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await requireRole(request, ["SUPER_ADMIN"]);
    const key = new URL(request.url).searchParams.get("key");
    const parsedKey = z.enum(SYSTEM_CONFIG_KEYS).parse(key);
    if (
      parsedKey === "community_reward_cap_duys" ||
      parsedKey === "claim_budget_cap_duys" ||
      parsedKey === "tokenomics_allocation_percentages"
    ) {
      throw new ApiError(409, "Required tokenomics settings cannot be deleted", "required_config");
    }
    await prisma.$transaction(async (tx) => {
      const prior = await tx.systemConfig.findUnique({ where: { key: parsedKey } });
      if (!prior) throw new ApiError(404, "Configuration key was not found", "config_not_found");
      await tx.systemConfig.delete({ where: { key: parsedKey } });
      await tx.adminAuditLog.create({
        data: {
          adminId: admin.id,
          key: parsedKey,
          oldValue: auditValue(prior.valueJson),
          newValue: Prisma.JsonNull,
          ipAddress: getClientIp(request)
        }
      });
    }, { isolationLevel: "Serializable" });
    await invalidateSystemConfigCache();
    return Response.json({ deleted: parsedKey });
  } catch (error) {
    return jsonError(error);
  }
}
