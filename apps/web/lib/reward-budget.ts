import { Prisma } from "@prisma/client";
import type { Prisma as PrismaTypes } from "@prisma/client";
import { ApiError } from "./api";

async function configuredCap(
  transaction: PrismaTypes.TransactionClient,
  key: "community_reward_cap_duys" | "claim_budget_cap_duys"
): Promise<number> {
  const config = await transaction.systemConfig.findUnique({ where: { key } });
  if (typeof config?.valueJson !== "number" || !Number.isFinite(config.valueJson) || config.valueJson <= 0) {
    throw new ApiError(503, `System configuration '${key}' is unavailable`, "configuration_unavailable");
  }
  return config.valueJson;
}

export function exceedsRewardBudget(
  currentTotal: string | Prisma.Decimal,
  rewards: Array<string | Prisma.Decimal>,
  cap: number
): boolean {
  const requestedTotal = rewards.reduce<Prisma.Decimal>(
    (total, reward) => total.plus(reward),
    new Prisma.Decimal(currentTotal)
  );
  return requestedTotal.greaterThan(new Prisma.Decimal(cap));
}

export function exceedsClaimBudget(
  authorizedTotal: string | Prisma.Decimal,
  newClaimAmount: string | Prisma.Decimal,
  cap: number
): boolean {
  return new Prisma.Decimal(authorizedTotal)
    .plus(newClaimAmount)
    .greaterThan(new Prisma.Decimal(cap));
}

export async function assertRewardBudgetAvailable(
  transaction: PrismaTypes.TransactionClient,
  rewards: Array<string | Prisma.Decimal>,
  currentTotal?: string
): Promise<void> {
  const cap = await configuredCap(transaction, "community_reward_cap_duys");
  const total = currentTotal ?? (await transaction.$queryRaw<Array<{ total: string }>>`
    SELECT COALESCE(SUM("totalMined"), 0)::text AS total FROM "User"
  `)[0]?.total ?? "0";
  if (exceedsRewardBudget(total, rewards, cap)) {
    throw new ApiError(409, "The community reward budget has been reached", "reward_budget_exhausted");
  }
}

export async function assertClaimAuthorizationBudgetAvailable(
  transaction: PrismaTypes.TransactionClient,
  amount: string | Prisma.Decimal
): Promise<void> {
  const cap = await configuredCap(transaction, "claim_budget_cap_duys");
  const claims = await transaction.claimTransaction.aggregate({ _sum: { amount: true } });
  const authorized = claims._sum.amount ?? new Prisma.Decimal(0);
  if (exceedsClaimBudget(authorized, amount, cap)) {
    throw new ApiError(409, "The configured claim authorization budget has been reached", "claim_budget_exhausted");
  }
}
