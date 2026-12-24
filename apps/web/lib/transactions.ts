import type { Prisma } from "@prisma/client";

export async function lockUser(
  transaction: Prisma.TransactionClient,
  userId: string
): Promise<void> {
  await transaction.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${userId}::uuid FOR UPDATE`;
}

export async function lockRewardLedger(transaction: Prisma.TransactionClient): Promise<void> {
  await transaction.$queryRaw`
    SELECT 1 AS locked
    FROM (SELECT pg_advisory_xact_lock(hashtext('duys:reward-ledger'))) AS ledger_lock
  `;
}

export function decimalString(value: number): string {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError("Reward amount must be a finite non-negative number");
  }
  return value.toFixed(8);
}
