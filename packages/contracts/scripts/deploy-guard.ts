export function assertMainnetReleaseApproved(
  chainId: number | undefined,
  approval = process.env.DUYS_MAINNET_RELEASE_APPROVED
): void {
  if (chainId === 56 && approval !== "true") {
    throw new Error(
      "BSC mainnet deployment is locked. Complete release reviews and set DUYS_MAINNET_RELEASE_APPROVED=true to proceed."
    );
  }
}
