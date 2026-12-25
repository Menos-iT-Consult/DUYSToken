import { expect } from "chai";
import { ethers } from "hardhat";
import { assertMainnetReleaseApproved } from "../scripts/deploy-guard";

describe("DUYS contracts", function () {
  it("blocks BSC mainnet deployment until explicitly approved", function () {
    expect(() => assertMainnetReleaseApproved(56, "")).to.throw(
      "BSC mainnet deployment is locked"
    );
    expect(() => assertMainnetReleaseApproved(56, "true")).not.to.throw();
    expect(() => assertMainnetReleaseApproved(97, undefined)).not.to.throw();
  });

  it("mints the fixed supply to the treasury", async function () {
    const [owner, treasury] = await ethers.getSigners();
    const token = await ethers.deployContract("DuysToken", [treasury.address]);
    await token.waitForDeployment();

    expect(await token.MAX_SUPPLY()).to.equal(ethers.parseUnits("1000000000", 18));
    expect(await token.balanceOf(treasury.address)).to.equal(await token.MAX_SUPPLY());
    expect(await token.owner()).to.equal(owner.address);
  });

  it("accepts a valid EIP-712 claim and prevents replay", async function () {
    const [owner, treasury, claimant, signer] = await ethers.getSigners();
    const token = await ethers.deployContract("DuysToken", [treasury.address]);
    await token.waitForDeployment();
    const claim = await ethers.deployContract("DuysClaim", [
      await token.getAddress(),
      signer.address
    ]);
    await claim.waitForDeployment();
    await token.connect(treasury).transfer(
      await claim.getAddress(),
      ethers.parseUnits("100", 18)
    );

    const amount = ethers.parseUnits("10", 18);
    const nonce = 0;
    const deadline = (await ethers.provider.getBlock("latest"))!.timestamp + 3600;
    const chainId = (await ethers.provider.getNetwork()).chainId;
    const domain = {
      name: "DUYS Claim",
      version: "1",
      chainId,
      verifyingContract: await claim.getAddress()
    };
    const types = {
      Claim: [
        { name: "claimant", type: "address" },
        { name: "amount", type: "uint256" },
        { name: "nonce", type: "uint256" },
        { name: "deadline", type: "uint256" }
      ]
    };
    const signature = await signer.signTypedData(domain, types, {
      claimant: claimant.address,
      amount,
      nonce,
      deadline
    });

    await expect(claim.connect(claimant).claim(amount, nonce, deadline, signature))
      .to.emit(claim, "Claimed")
      .withArgs(claimant.address, amount, nonce);
    expect(await claim.nonces(claimant.address)).to.equal(1);
    await expect(claim.connect(claimant).claim(amount, nonce, deadline, signature))
      .to.be.reverted;
  });

  it("allows the owner to pause and rotate the signer", async function () {
    const [owner, treasury, signer, newSigner] = await ethers.getSigners();
    const token = await ethers.deployContract("DuysToken", [treasury.address]);
    await token.waitForDeployment();
    const claim = await ethers.deployContract("DuysClaim", [
      await token.getAddress(),
      signer.address
    ]);
    await claim.waitForDeployment();

    await claim.connect(owner).setSigner(newSigner.address);
    expect(await claim.signer()).to.equal(newSigner.address);
    await claim.connect(owner).pause();
    expect(await claim.paused()).to.equal(true);
    await claim.connect(owner).unpause();
    expect(await claim.paused()).to.equal(false);
  });
});
