import { getAddress } from "viem";

export function detectEvmWalletNetwork(address: string):
  { address: `0x${string}`; network: "BEP-20 / ERC-20"; compatible: ["BEP-20", "ERC-20"] } {
  const normalized = address.trim();
  if (!/^0x[a-fA-F0-9]{40}$/.test(normalized)) {
    throw new Error("Enter a valid 42-character 0x Ethereum-compatible wallet address.");
  }
  let checksumAddress: `0x${string}`;
  try {
    checksumAddress = getAddress(normalized) as `0x${string}`;
  } catch {
    throw new Error("The wallet address is not a valid Ethereum-compatible address.");
  }
  return {
    address: checksumAddress,
    network: "BEP-20 / ERC-20",
    compatible: ["BEP-20", "ERC-20"]
  };
}
