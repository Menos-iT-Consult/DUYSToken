import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture, time } from "@nomicfoundation/hardhat-network-helpers";

const CLAIM_TYPES = {
  Claim: [
    { name: "claimant", type: "address" },
    { name: "amount", type: "uint256" },
    { name: "nonce", type: "uint256" },
    { name: "deadline", type: "uint256" }
  ]
};

async function deployFixture() {
  const [owner, treasury, claimant, other, signer, replacementSigner, recipient] =
    await ethers.getSigners();
  const token = await ethers.deployContract("DuysToken", [treasury.address]);
  await token.waitForDeployment();

  const claim = await ethers.deployContract("DuysClaim", [
    await token.getAddress(),
    signer.address
  ]);
  await claim.waitForDeployment();

  const claimPool = ethers.parseUnits("1000", 18);
  await token.connect(treasury).transfer(await claim.getAddress(), claimPool);

  return {
    owner,
    treasury,
    claimant,
    other,
    signer,
    replacementSigner,
    recipient,
    token,
    claim,
    claimPool
  };
}

async function signClaim(
  signer: Awaited<ReturnType<typeof ethers.getSigners>>[number],
  claimAddress: string,
  chainId: bigint,
  claimant: string,
  amount: bigint,
  nonce: bigint,
  deadline: bigint
) {
  return signer.signTypedData(
    { name: "DUYS Claim", version: "1", chainId, verifyingContract: claimAddress },
    CLAIM_TYPES,
    { claimant, amount, nonce, deadline }
  );
}

describe("DuysToken", function () {
  it("mints the fixed maximum supply to the treasury and rejects a zero treasury", async function () {
    const { token, treasury } = await loadFixture(deployFixture);
    const maxSupply = ethers.parseUnits("1000000000", 18);

    expect(await token.MAX_SUPPLY()).to.equal(maxSupply);
    expect(await token.totalSupply()).to.equal(maxSupply);
    expect(await token.balanceOf(treasury.address)).to.equal(maxSupply - ethers.parseUnits("1000", 18));

    const Token = await ethers.getContractFactory("DuysToken");
    await expect(Token.deploy(ethers.ZeroAddress)).to.be.revertedWithCustomError(
      Token,
      "ZeroTreasuryAddress"
    );
  });
});

describe("DuysClaim", function () {
  it("pays a valid claimant and records their nonce and cumulative amount", async function () {
    const { claim, token, claimant, signer } = await loadFixture(deployFixture);
    const amount = ethers.parseUnits("25", 18);
    const nonce = 0n;
    const deadline = BigInt(await time.latest()) + 3600n;
    const network = await ethers.provider.getNetwork();
    const signature = await signClaim(
      signer,
      await claim.getAddress(),
      network.chainId,
      claimant.address,
      amount,
      nonce,
      deadline
    );

    await expect(claim.connect(claimant).claim(amount, nonce, deadline, signature))
      .to.emit(claim, "Claimed")
      .withArgs(claimant.address, amount, nonce);

    expect(await token.balanceOf(claimant.address)).to.equal(amount);
    expect(await claim.nonces(claimant.address)).to.equal(1n);
    expect(await claim.claimedAmount(claimant.address)).to.equal(amount);
    expect(await claim.totalClaimed()).to.equal(amount);
  });

  it("rejects replayed, out-of-order, expired, zero-value, and unauthorized claims", async function () {
    const { claim, claimant, other, signer } = await loadFixture(deployFixture);
    const amount = ethers.parseUnits("10", 18);
    const nonce = 0n;
    const deadline = BigInt(await time.latest()) + 3600n;
    const network = await ethers.provider.getNetwork();
    const signature = await signClaim(
      signer,
      await claim.getAddress(),
      network.chainId,
      claimant.address,
      amount,
      nonce,
      deadline
    );

    await expect(claim.connect(claimant).claim(amount, 1n, deadline, signature))
      .to.be.revertedWithCustomError(claim, "InvalidNonce")
      .withArgs(0n, 1n);
    await expect(claim.connect(other).claim(amount, nonce, deadline, signature))
      .to.be.revertedWithCustomError(claim, "InvalidSigner");
    await expect(claim.connect(claimant).claim(0n, nonce, deadline, signature))
      .to.be.revertedWithCustomError(claim, "InvalidAmount");
    await time.increaseTo(Number(deadline + 1n));
    await expect(claim.connect(claimant).claim(amount, nonce, deadline, signature))
      .to.be.revertedWithCustomError(claim, "SignatureExpired");
  });

  it("requires a fresh nonce for subsequent claims and supports signer rotation", async function () {
    const { claim, claimant, signer, replacementSigner } = await loadFixture(deployFixture);
    const amount = ethers.parseUnits("5", 18);
    const nonce = 0n;
    const deadline = BigInt(await time.latest()) + 3600n;
    const network = await ethers.provider.getNetwork();
    const signature = await signClaim(
      signer,
      await claim.getAddress(),
      network.chainId,
      claimant.address,
      amount,
      nonce,
      deadline
    );

    await claim.connect(claimant).claim(amount, nonce, deadline, signature);
    await expect(claim.connect(claimant).claim(amount, nonce, deadline, signature))
      .to.be.revertedWithCustomError(claim, "InvalidNonce")
      .withArgs(1n, 0n);

    await claim.setSigner(replacementSigner.address);
    const nextSignature = await signClaim(
      replacementSigner,
      await claim.getAddress(),
      network.chainId,
      claimant.address,
      amount,
      1n,
      deadline
    );
    await claim.connect(claimant).claim(amount, 1n, deadline, nextSignature);
    expect(await claim.claimedAmount(claimant.address)).to.equal(amount * 2n);
  });

  it("allows only the owner to pause and blocks claims until unpaused", async function () {
    const { claim, claimant, other, signer } = await loadFixture(deployFixture);
    const amount = ethers.parseUnits("1", 18);
    const nonce = 0n;
    const deadline = BigInt(await time.latest()) + 3600n;
    const network = await ethers.provider.getNetwork();
    const signature = await signClaim(
      signer,
      await claim.getAddress(),
      network.chainId,
      claimant.address,
      amount,
      nonce,
      deadline
    );

    await expect(claim.connect(other).pause()).to.be.revertedWithCustomError(
      claim,
      "OwnableUnauthorizedAccount"
    );
    await claim.pause();
    await expect(claim.connect(claimant).claim(amount, nonce, deadline, signature))
      .to.be.revertedWithCustomError(claim, "EnforcedPause");
    await claim.unpause();
    await claim.connect(claimant).claim(amount, nonce, deadline, signature);
    expect(await claim.claimedAmount(claimant.address)).to.equal(amount);
  });

  it("limits emergency withdrawals to paused, non-DUYS assets", async function () {
    const { claim, token, owner, other, recipient } = await loadFixture(deployFixture);
    const auxiliaryToken = await ethers.deployContract("DuysToken", [owner.address]);
    await auxiliaryToken.waitForDeployment();
    const rescueAmount = ethers.parseUnits("2", 18);
    await auxiliaryToken.transfer(await claim.getAddress(), rescueAmount);

    await expect(
      claim.emergencyWithdrawToken(auxiliaryToken, recipient.address, rescueAmount)
    ).to.be.revertedWithCustomError(claim, "EnforcedPause");
    await claim.pause();
    await expect(
      claim.connect(other).emergencyWithdrawToken(auxiliaryToken, recipient.address, rescueAmount)
    ).to.be.revertedWithCustomError(claim, "OwnableUnauthorizedAccount");
    await expect(
      claim.emergencyWithdrawToken(token, recipient.address, 1n)
    ).to.be.revertedWithCustomError(claim, "ClaimTokenCannotBeRescued");

    await claim.emergencyWithdrawToken(auxiliaryToken, recipient.address, rescueAmount);
    expect(await auxiliaryToken.balanceOf(recipient.address)).to.equal(rescueAmount);

    const nativeAmount = ethers.parseEther("1");
    await owner.sendTransaction({ to: await claim.getAddress(), value: nativeAmount });
    await expect(claim.emergencyWithdrawNative(recipient.address, nativeAmount))
      .to.emit(claim, "EmergencyNativeWithdrawal")
      .withArgs(recipient.address, nativeAmount);
  });
});
