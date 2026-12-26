import { bsc, bscTestnet } from "viem/chains";
import { createPublicClient, erc20Abi, formatUnits, getAddress, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { ApiError } from "./api";

const claimAbi = [
  {
    type: "function",
    name: "signer",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "address" }]
  },
  {
    type: "function",
    name: "totalClaimed",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }]
  }
] as const;

export async function readClaimContractReserve() {
  const rpcUrl = process.env.BSC_RPC_URL;
  const chainId = Number(process.env.BSC_CHAIN_ID);
  const tokenAddressValue = process.env.DUYS_TOKEN_ADDRESS;
  const claimAddressValue = process.env.DUYS_CLAIM_ADDRESS;
  if (!rpcUrl || !tokenAddressValue || !claimAddressValue) {
    throw new ApiError(503, "BSC reserve details are not fully configured", "claim_reserve_unavailable");
  }

  const chain = chainId === bsc.id ? bsc : chainId === bscTestnet.id ? bscTestnet : null;
  if (!chain) {
    throw new ApiError(503, "The configured BSC network is unsupported", "claim_reserve_unavailable");
  }

  let tokenAddress: `0x${string}`;
  let claimAddress: `0x${string}`;
  let treasuryAddress: `0x${string}` | null = null;
  try {
    tokenAddress = getAddress(tokenAddressValue);
    claimAddress = getAddress(claimAddressValue);
    treasuryAddress = process.env.TREASURY_ADDRESS
      ? getAddress(process.env.TREASURY_ADDRESS)
      : null;
  } catch {
    throw new ApiError(503, "A configured BSC address is invalid", "claim_reserve_unavailable");
  }

  let backendSignerAddress: `0x${string}` | null = null;
  if (process.env.CLAIM_SIGNER_PRIVATE_KEY) {
    try {
      backendSignerAddress = privateKeyToAccount(
        process.env.CLAIM_SIGNER_PRIVATE_KEY as `0x${string}`
      ).address;
    } catch {
      throw new ApiError(503, "The configured claim signer key is invalid", "claim_reserve_unavailable");
    }
  }

  try {
    const client = createPublicClient({ chain, transport: http(rpcUrl, { timeout: 8000 }) });
    const [balance, totalClaimed, signer] = await Promise.all([
      client.readContract({
        address: tokenAddress,
        abi: erc20Abi,
        functionName: "balanceOf",
        args: [claimAddress]
      }),
      client.readContract({
        address: claimAddress,
        abi: claimAbi,
        functionName: "totalClaimed"
      }),
      client.readContract({
        address: claimAddress,
        abi: claimAbi,
        functionName: "signer"
      })
    ]);
    return {
      chainId,
      network: chain.name,
      tokenAddress,
      claimAddress,
      treasuryAddress,
      signerAddress: signer,
      backendSignerAddress,
      signerMatches: backendSignerAddress?.toLowerCase() === signer.toLowerCase(),
      balance: formatUnits(balance, 18),
      totalClaimed: formatUnits(totalClaimed, 18)
    };
  } catch (error) {
    console.error("Could not read the DUYS claim contract reserve", error);
    throw new ApiError(503, "Could not verify the live claim contract reserve", "claim_reserve_unavailable");
  }
}
