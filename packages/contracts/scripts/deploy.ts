import { ethers, network } from "hardhat";
import { assertMainnetReleaseApproved } from "./deploy-guard";

function requiredAddress(name: string): string {
  const value = process.env[name];
  if (!value || !ethers.isAddress(value)) {
    throw new Error(`${name} must be set to a valid address`);
  }
  return value;
}

async function main(): Promise<void> {
  assertMainnetReleaseApproved(network.config.chainId);
  const [deployer] = await ethers.getSigners();
  const treasury = requiredAddress("TREASURY_ADDRESS");
  const claimSigner = requiredAddress("CLAIM_SIGNER_ADDRESS");
  const fundingAmount = process.env.CLAIM_FUNDING_AMOUNT;
  const funding = fundingAmount ? ethers.parseUnits(fundingAmount, 18) : 0n;

  if (funding > 0n && deployer.address.toLowerCase() !== treasury.toLowerCase()) {
    throw new Error("The deployer must control TREASURY_ADDRESS to fund the claim contract");
  }

  const token = await ethers.deployContract("DuysToken", [treasury]);
  await token.waitForDeployment();

  const claim = await ethers.deployContract("DuysClaim", [
    await token.getAddress(),
    claimSigner
  ]);
  await claim.waitForDeployment();

  if (funding > 0n) {
    const fundingTransaction = await token.transfer(await claim.getAddress(), funding);
    await fundingTransaction.wait();
  }

  console.log(`DuysToken: ${await token.getAddress()}`);
  console.log(`DuysClaim: ${await claim.getAddress()}`);
  console.log(`Treasury: ${treasury}`);
  console.log(`Claim signer: ${claimSigner}`);
  if (funding > 0n) {
    console.log(`Claim pool funded: ${fundingAmount} DUYS`);
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
