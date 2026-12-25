import type { KycStatus, Prisma } from "@prisma/client";

export function rewardBalanceUpdateForKyc(
  kycStatus: KycStatus,
  amount: string
): Pick<Prisma.UserUpdateInput, "verifiedBalance" | "unverifiedBalance"> {
  return kycStatus === "APPROVED"
    ? { verifiedBalance: { increment: amount } }
    : { unverifiedBalance: { increment: amount } };
}
