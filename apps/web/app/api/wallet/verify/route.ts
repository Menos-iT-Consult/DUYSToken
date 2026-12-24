import { getAddress, verifyMessage } from "viem";
import { walletVerifySchema } from "@duys/shared";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, getApplicationOrigin, jsonError, readJson } from "@/lib/api";
import { getFreshSystemConfigValue } from "@/lib/system-config";

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    const walletSubmissionEnabled = await getFreshSystemConfigValue("wallet_submission_enabled");
    if (walletSubmissionEnabled !== true) {
      throw new ApiError(403, "Wallet submission is currently locked by an administrator", "wallet_submission_locked");
    }
    const input = walletVerifySchema.parse(await readJson(request));
    let walletAddress: `0x${string}`;
    try {
      walletAddress = getAddress(input.walletAddress) as `0x${string}`;
    } catch {
      throw new ApiError(400, "Wallet address is invalid", "invalid_wallet_address");
    }
    const updated = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "WalletChallenge" WHERE "id" = ${input.challengeId}::uuid FOR UPDATE`;
      const challenge = await tx.walletChallenge.findUnique({ where: { id: input.challengeId } });
      if (!challenge || challenge.userId !== user.id ||
          challenge.walletAddress.toLowerCase() !== walletAddress.toLowerCase() ||
          challenge.consumedAt || challenge.expiresAt <= new Date()) {
        throw new ApiError(400, "Wallet challenge is invalid or expired", "invalid_challenge");
      }
      const origin = getApplicationOrigin();

      const message = [
        "Verify this wallet for DUYS.",
        `Domain: ${origin}`,
        `Challenge: ${challenge.id}`,
        `Nonce: ${challenge.nonce}`,
        `Expires: ${challenge.expiresAt.toISOString()}`
      ].join("\n");
      let valid = false;
      try {
        valid = await verifyMessage({
          address: walletAddress,
          message,
          signature: input.signature as `0x${string}`
        });
      } catch {
        valid = false;
      }
      if (!valid) throw new ApiError(400, "Wallet signature is invalid", "invalid_signature");

      await tx.walletChallenge.update({
        where: { id: challenge.id },
        data: { consumedAt: new Date() }
      });
      return tx.user.update({
        where: { id: user.id },
        data: { walletAddress, walletVerifiedAt: new Date() },
        select: { walletAddress: true, walletVerifiedAt: true }
      });
    }, { isolationLevel: "Serializable" });
    return Response.json({ wallet: updated });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") {
      return Response.json({
        error: { code: "wallet_already_linked", message: "Wallet is already linked to another account" }
      }, { status: 409 });
    }
    return jsonError(error);
  }
}
