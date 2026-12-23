import { randomBytes, randomUUID } from "node:crypto";
import { getAddress } from "viem";
import { walletChallengeSchema } from "@duys/shared";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, getApplicationOrigin, jsonError, readJson } from "@/lib/api";

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    const input = walletChallengeSchema.parse(await readJson(request));
    const origin = getApplicationOrigin();
    let walletAddress: `0x${string}`;
    try {
      walletAddress = getAddress(input.walletAddress) as `0x${string}`;
    } catch {
      throw new ApiError(400, "Wallet address is invalid", "invalid_wallet_address");
    }

    const id = randomUUID();
    const nonce = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    await prisma.walletChallenge.deleteMany({ where: { expiresAt: { lte: new Date() } } });
    await prisma.walletChallenge.create({
      data: { id, userId: user.id, walletAddress, nonce, expiresAt }
    });
    const message = [
      "Verify this wallet for DUYS.",
      `Domain: ${origin}`,
      `Challenge: ${id}`,
      `Nonce: ${nonce}`,
      `Expires: ${expiresAt.toISOString()}`
    ].join("\n");
    return Response.json({ challengeId: id, walletAddress, message, expiresAt });
  } catch (error) {
    return jsonError(error);
  }
}
