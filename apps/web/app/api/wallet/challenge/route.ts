import { walletChallengeSchema } from "@duys/shared";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, jsonError, readJson } from "@/lib/api";
import { getFreshSystemConfigValue } from "@/lib/system-config";
import { detectEvmWalletNetwork } from "@/lib/wallet";

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    const walletSubmissionEnabled = await getFreshSystemConfigValue("wallet_submission_enabled");
    if (walletSubmissionEnabled !== true) {
      throw new ApiError(403, "Wallet submission is currently locked by an administrator", "wallet_submission_locked");
    }
    const input = walletChallengeSchema.parse(await readJson(request));
    let detected;
    try {
      detected = detectEvmWalletNetwork(input.walletAddress);
    } catch (detectError) {
      throw new ApiError(400, detectError instanceof Error ? detectError.message : "Wallet address is invalid", "invalid_wallet_address");
    }
    try {
      const submitted = await prisma.user.update({
        where: { id: user.id },
        data: {
          walletAddress: detected.address,
          walletNetwork: detected.network,
          walletSubmittedAt: new Date(),
          walletVerifiedAt: null
        },
        select: { walletAddress: true, walletNetwork: true, walletSubmittedAt: true, walletVerifiedAt: true }
      });
      return Response.json({
        wallet: submitted,
        network: detected.network,
        compatibleNetworks: detected.compatible,
        status: "PENDING_ADMIN_REVIEW"
      });
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "P2002") {
        throw new ApiError(409, "This wallet address is already submitted to another account", "wallet_already_linked");
      }
      throw error;
    }
  } catch (error) {
    return jsonError(error);
  }
}
