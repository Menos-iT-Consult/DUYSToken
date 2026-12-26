import { randomUUID } from "node:crypto";
import { privateKeyToAccount } from "viem/accounts";
import { getAddress } from "viem";
import { claimPrepareSchema } from "@duys/shared";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import {
  ApiError,
  jsonError,
  readJson,
  requiredConfigValue,
  isFiniteNumber
} from "@/lib/api";
import { getFreshSystemConfigValue, getSystemConfig } from "@/lib/system-config";
import { lockRewardLedger, lockUser } from "@/lib/transactions";
import { assertClaimAuthorizationBudgetAvailable } from "@/lib/reward-budget";

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    const input = claimPrepareSchema.parse(await readJson(request));
    let walletAddress: `0x${string}`;
    try {
      walletAddress = getAddress(input.walletAddress) as `0x${string}`;
    } catch {
      throw new ApiError(400, "Wallet address is invalid", "invalid_wallet_address");
    }

    const config = await getSystemConfig();
    const values = config as unknown as Record<string, unknown>;
    const claimEnabled = requiredConfigValue(
      { tge_claim_enabled: await getFreshSystemConfigValue("tge_claim_enabled") },
      "tge_claim_enabled",
      (value): value is boolean => typeof value === "boolean"
    );
    const requireKyc = requiredConfigValue(values, "require_kyc_for_claim", (value): value is boolean =>
      typeof value === "boolean");
    const requireWallet = requiredConfigValue(values, "require_wallet_for_claim", (value): value is boolean =>
      typeof value === "boolean");
    const minimum = requiredConfigValue(values, "min_claim_amount_duys", (value): value is number =>
      isFiniteNumber(value) && value >= 0);
    const maintenanceMode = requiredConfigValue(values, "maintenance_mode", (value): value is boolean =>
      typeof value === "boolean");
    if (!claimEnabled) throw new ApiError(503, "Token claims are not enabled", "claims_disabled");
    if (maintenanceMode) throw new ApiError(503, "Claims are temporarily unavailable", "maintenance_mode");
    if (!process.env.CLAIM_SIGNER_PRIVATE_KEY) {
      throw new ApiError(503, "Claim signing is not configured", "claim_signer_unavailable");
    }
    let signer;
    try {
      signer = privateKeyToAccount(process.env.CLAIM_SIGNER_PRIVATE_KEY as `0x${string}`);
    } catch {
      throw new ApiError(503, "Claim signing is not configured", "claim_signer_unavailable");
    }

    const claim = await prisma.$transaction(async (tx) => {
      await lockRewardLedger(tx);
      await lockUser(tx, user.id);
      const current = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
      if (requireKyc && current.kycStatus !== "APPROVED") {
        throw new ApiError(403, "Approved KYC is required to claim", "kyc_required");
      }
      if (requireWallet &&
          (current.walletAddress?.toLowerCase() !== walletAddress.toLowerCase() || !current.walletVerifiedAt)) {
        throw new ApiError(403, "Verify this wallet before claiming", "wallet_verification_required");
      }

      const amount = current.verifiedBalance;
      if (amount.comparedTo(minimum) < 0 || amount.comparedTo(0) <= 0) {
        throw new ApiError(409, "Verified balance is below the claim minimum", "claim_minimum_not_met");
      }
      await assertClaimAuthorizationBudgetAvailable(tx, amount);
      const lastClaim = await tx.claimTransaction.aggregate({
        where: { userId: user.id },
        _max: { nonce: true }
      });
      const nonce = lastClaim._max.nonce ?? 0;
      const claimId = randomUUID();
      const amountString = amount.toFixed(8);
      if (!process.env.DUYS_CLAIM_ADDRESS) {
        throw new ApiError(503, "Claim contract is not configured", "claim_contract_unavailable");
      }
      let claimContractAddress: `0x${string}`;
      try {
        claimContractAddress = getAddress(process.env.DUYS_CLAIM_ADDRESS) as `0x${string}`;
      } catch {
        throw new ApiError(503, "Claim contract address is invalid", "claim_contract_unavailable");
      }
      const deadlineValue = requiredConfigValue(
        values,
        "claim_signature_deadline_seconds",
        (value): value is number => isFiniteNumber(value) && value > 0
      );
      const chainId = Number(process.env.BSC_CHAIN_ID);
      if (!Number.isInteger(chainId) || chainId <= 0) {
        throw new ApiError(503, "BSC chain is not configured", "claim_chain_unavailable");
      }
      const deadline = Math.floor(Date.now() / 1000) + Math.floor(deadlineValue);
      const [wholeUnits, fractionalUnits = ""] = amountString.split(".");
      const amountUnits =
        BigInt(wholeUnits || "0") * (10n ** 18n) +
        BigInt((fractionalUnits + "0000000000").slice(0, 18));
      const signature = await signer.signTypedData({
        domain: {
          name: "DUYS Claim",
          version: "1",
          chainId,
          verifyingContract: claimContractAddress
        },
        types: {
          Claim: [
            { name: "claimant", type: "address" },
            { name: "amount", type: "uint256" },
            { name: "nonce", type: "uint256" },
            { name: "deadline", type: "uint256" }
          ]
        },
        primaryType: "Claim",
        message: {
          claimant: walletAddress,
          amount: amountUnits,
          nonce: BigInt(nonce),
          deadline: BigInt(deadline)
        }
      });
      const record = await tx.claimTransaction.create({
        data: {
          id: claimId,
          userId: user.id,
          walletAddress,
          amount: amountString,
          nonce,
          signature,
          status: "SIGNED"
        }
      });
      await tx.user.update({
        where: { id: user.id },
        data: { verifiedBalance: { decrement: amount } }
      });
      return { record, deadline, chainId };
    }, { isolationLevel: "Serializable" });

    return Response.json({
      claimId: claim.record.id,
      walletAddress: claim.record.walletAddress,
      amount: claim.record.amount,
      nonce: claim.record.nonce,
      signature: claim.record.signature,
      deadline: claim.deadline,
      chainId: claim.chainId,
      contractAddress: process.env.DUYS_CLAIM_ADDRESS,
      status: claim.record.status
    }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
