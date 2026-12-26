# DUYS Whitepaper

**Discussion draft v0.1 — subject to review; not an offer or promise of token value**

## 1. Executive summary

DUYS is a community rewards platform built around the DUYS token. Its web and
mobile applications let members accrue server-tracked rewards through timed
mining sessions, eligible community activities, referrals, and rewarded ads.
Eligible balances may be claimed as DUYS on BNB Smart Chain (BSC) after the
platform's claim controls are enabled.

“Mining” describes the platform's scheduled reward accounting. It is not
proof-of-work, does not use a member's device to mine a blockchain, and does not
secure BSC consensus. Reward balances are recorded by the platform before any
on-chain claim.

The DUYS token contract defines a maximum supply of 1,000,000,000 DUYS with 18
decimals. At deployment, that full supply is minted to a treasury address.
There is no token mint function for future issuance. The separate claim contract
can transfer tokens only when funded and when presented with a valid,
server-authorized signature.

## 2. Vision and product

DUYS aims to make participation in a digital community measurable and
rewardable, while giving members a simple way to track activity and referral
progress. The product combines:

- Web and Expo mobile account experiences.
- Timed, server-accounted reward sessions and a member leaderboard.
- Referral and administrator-published task rewards.
- Optional rewarded-ad boosts.
- Identity and wallet checks before token claims.
- An on-chain token and signed-claim flow designed for BSC.

These features are not a promise that every activity will earn a fixed amount.
Platform settings, eligibility checks, limits, availability, and applicable
terms govern participation.

## 3. How rewards work

### 3.1 Cloud reward sessions

The platform's seeded settings define a 24-hour session and an initial rate of
1 DUYS per hour. A member may claim and restart after the session ends; the
application also supports an early restart after 12 hours, crediting elapsed
session time before starting a new session. A normal end-of-session claim
credits the configured session duration. The server calculates rewards using
the effective rate. Session duration and rate are configurable, so these seed
values are not guaranteed future terms.

The server records reward events and account balances. A session reward first
appears in the platform ledger; it does not directly mint or transfer tokens
on BSC.

### 3.2 Reward-rate epochs

The seeded rate model halves the base rate whenever the platform-wide
`totalMined` counter reaches another 100,000,000 DUYS. This is an off-chain
reward-rate rule, not an on-chain token emission schedule. The counter includes
recorded platform rewards and is not currently an on-chain supply oracle.

The configurable community reward cap is enforced across new reward credits,
but it does not replace reconciliation of the off-chain ledger, token
allocation, and funded claim treasury. See [Tokenomics](./tokenomics.md).

### 3.3 Other reward activities

- **Referrals:** the seeded new-member signup bonus is 5 DUYS. The seeded
  referrer rate is 10% of that amount (0.5 DUYS at the seeded values). These
  values are configurable and may change under published program rules.
- **Tasks:** administrators can publish tasks and set rewards. The current
  implementation compares a submitted HTTPS reference URL with the task URL;
  that comparison does not independently prove that the linked social action
  occurred.
- **Rewarded ads:** the seeded boost is 0.5 DUYS per verified event, with a
  maximum of 10 events per session and a 60-second cooldown. The ad provider's
  signed server callback is checked before crediting. These settings are
  configurable.

Eligibility, anti-abuse checks, program terms, and platform availability apply
to all reward sources. No reward is guaranteed solely by account creation,
referral, or an attempted activity.

## 4. DUYS token and claims

The DUYS token is an ERC-20 token named **DUYS Token** with symbol **DUYS** and
18 decimals. The contract mints 1,000,000,000 DUYS to the configured treasury
at deployment. Holders can burn tokens; the contract has no function to mint
more. The supply is therefore capped at the initial amount and can decrease
through burns.

The claim contract is separately deployed and must be funded by the treasury.
The platform prepares a claim against a member's verified balance and signs an
EIP-712 authorization. The contract checks the claimant, amount, nonce,
deadline, and signer before transferring DUYS. Per-address nonces prevent
replay. A valid signature cannot make an unfunded contract solvent.

The seeded launch controls keep on-chain claim preparation disabled by default.
The seeded claim settings also require approved KYC, a verified wallet, and a
minimum claim of 10 DUYS. Administrators can change some platform settings;
deployment state and final launch terms must be checked independently.

The code currently implements a token and claim mechanism, not staking,
governance, protocol fees, or a payment network. Any future utility in those
areas is exploratory until separately designed, approved, and released.

## 5. Security, privacy, and operations

The platform uses server-side reward accounting, authenticated sessions,
idempotency checks, and database transactions for sensitive reward changes.
The claim contract uses typed signatures, nonce tracking, pausing, and
reentrancy protection. These controls reduce specific risks but do not
eliminate software, operational, key-management, or smart-contract risk.

KYC workflows support consent-based identity screening and human review.
Biometric screening is not a final decision: an authorized reviewer makes the
final KYC decision. Sensitive KYC evidence is intended to remain in private
storage with configured retention. KYC availability and requirements depend
on operational readiness and applicable law.

Mainnet deployment is guarded in the repository and should remain blocked
until independent contract review, production key controls, operational
testing, and legal and privacy reviews are complete.

## 6. Roadmap and tokenomics

The proposed phases and allocation model are maintained separately:

- [Roadmap](./roadmap.md)
- [Tokenomics](./tokenomics.md)

They are planning drafts, not contractual commitments. Allocation percentages,
vesting, launch timing, utility, and eligibility rules require approval and
may change before launch.

## 7. Risks and important notices

DUYS is an early-stage software and token project. Members may lose access to
accounts or rewards; bugs, outages, fraud, changing rules, regulatory action,
market conditions, or insufficient treasury funding may affect reward
availability or claims. A platform balance is not an on-chain token until a
claim succeeds on the relevant network.

Nothing in this draft is investment, financial, tax, or legal advice, an offer
to sell securities or tokens, a guarantee of listing or liquidity, or a
promise of profit. Token eligibility and access may be restricted by
jurisdiction. Final public materials require legal review and approved launch
terms.
