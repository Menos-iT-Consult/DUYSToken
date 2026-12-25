# DUYS Tokenomics

**Discussion draft v0.1 — proposed allocation, not an approved distribution**

## 1. On-chain facts in the current code

| Parameter | Current implementation |
| --- | --- |
| Token name / symbol | DUYS Token / DUYS |
| Network target | BNB Smart Chain; deployment addresses are not asserted here |
| Decimals | 18 |
| Initial and maximum supply | 1,000,000,000 DUYS |
| Initial recipient | Treasury address supplied at deployment |
| Additional minting | No mint function after deployment |
| Burns | Holders can burn; actual supply can fall below the maximum |
| Transfer taxes / rebase | None implemented |
| Claim mechanism | Separate, treasury-funded contract with server-signed EIP-712 claims |

The token contract mints the entire supply to the treasury. The allocation
below is a proposed treasury-management plan; it is **not** currently encoded
as separate token balances, vesting contracts, or on-chain limits.

## 2. Proposed allocation

| Allocation | Share | DUYS | Proposed purpose |
| --- | ---: | ---: | --- |
| Community rewards and engagement | 55% | 550,000,000 | Session rewards, referrals, eligible tasks, and rewarded-ad incentives |
| Ecosystem growth and partnerships | 12% | 120,000,000 | Integrations, grants, community programs, and ecosystem development |
| Liquidity provision | 10% | 100,000,000 | Staged liquidity support, subject to market and legal review |
| Treasury and contingency reserve | 10% | 100,000,000 | Audits, infrastructure, compliance, and exceptional operating needs |
| Core contributors | 8% | 80,000,000 | Contributor compensation, subject to vesting |
| Advisors | 3% | 30,000,000 | Documented advisory services, subject to vesting |
| Launch and community distribution | 2% | 20,000,000 | A limited launch campaign under published eligibility rules |
| **Total** | **100%** | **1,000,000,000** | |

These figures are a starting proposal only. Before publication as final terms,
the project must approve the allocations, identify accountable custodians,
specify recipients and eligibility, and publish wallet-level disclosures.

## 3. Proposed release controls

The following are planning assumptions for review, not implemented contract
features:

- **Community rewards:** release only as rewards are earned under published
  rules, within a hard lifetime cap of 550,000,000 DUYS. The cap must be
  enforced by the reward service and reconciled to funded on-chain claims.
- **Ecosystem growth:** milestone-based grants and partnerships with public
  reporting; proposed release period of 48 months.
- **Liquidity:** staged deployment only after market, legal, and custody
  reviews. Any liquidity-provider token lock and its duration must be
  independently verifiable before launch.
- **Treasury reserve:** multisignature custody and documented approval for
  withdrawals; publish periodic balance and use-of-funds reports.
- **Core contributors:** proposed 12-month cliff followed by 36 months of
  monthly vesting.
- **Advisors:** proposed 6-month cliff followed by 18 months of monthly
  vesting, tied to written service agreements.
- **Launch/community distribution:** publish eligibility, exclusions, claim
  windows, and anti-abuse rules before any distribution. No airdrop or
  immediate unlock is promised by this draft.

Exact custodians, vesting start dates, cliff treatment, unlock schedules, and
reporting cadence remain to be approved. The percentages and proposed vesting
do not currently have on-chain enforcement.

## 4. Off-chain reward model in the repository

The current seeded platform settings are:

| Setting | Seed value | Notes |
| --- | ---: | --- |
| Base session reward rate | 1 DUYS/hour | Off-chain configurable rate |
| Session duration | 24 hours | Configurable |
| Early restart eligibility | 12 hours | Code rule; restart credits elapsed time |
| Halving threshold | 100,000,000 DUYS | Based on platform `totalMined`, not chain supply |
| Halving multiplier | 0.5 | Applied at each calculated epoch |
| New-member referral bonus | 5 DUYS | One-time seeded value |
| Referrer rate | 10% | Seeded as a fraction of the new-member bonus |
| Rewarded-ad boost | 0.5 DUYS/event | Configurable; initially follows halving |
| Rewarded ads per session | 10 | Seeded maximum |
| Rewarded-ad cooldown | 60 seconds | Seeded minimum delay |

Administrator-managed task rewards have no single fixed seed amount. These
values may be changed through platform controls and are not immutable token
contract parameters.

## 5. Critical supply and liability control

The on-chain 1,000,000,000 DUYS maximum does not automatically cap rewards
recorded by the application. The platform's `totalMined` counter and halving
calculation are off-chain, and the claim contract only transfers tokens that
have been deposited into it.

Before mainnet claims, the project must:

1. Enforce a total lifetime cap on each approved allocation, especially the
   proposed 550,000,000 DUYS community budget.
2. Reconcile issued, pending, verified, and claimed amounts against those
   caps.
3. Ensure reward liabilities cannot exceed the available allocation and
   funded claim reserves.
4. Define what happens at the cap: stop accrual, close programs, or use another
   explicitly approved policy. The current code does not establish this
   policy.
5. Publish funding and reconciliation procedures and test insufficient-reserve
   behavior before enabling claims.

## 6. Utility and market policy

The current code supports reward accrual and a signed claim to an ERC-20
balance. It does not implement staking, governance, fee sharing, or required
token use for platform access. Those possibilities require separate design and
approval.

No exchange listing, price, liquidity depth, yield, or return is guaranteed.
Liquidity allocation, if approved, is subject to market, legal, and custody
risks and must be disclosed before use.

## 7. Decisions required before final publication

- Approve or replace the proposed allocation percentages.
- Approve contributor/advisor vesting and identify how it will be enforced.
- Decide whether the 100,000,000-activity halving thresholds should be aligned
  with the 550,000,000 community cap.
- Specify how activity rewards map to token-denominated liabilities and
  enforce a hard budget across all reward categories.
- Set treasury multisignature, claim-contract funding, signer rotation, and
  public reporting policies.
- Complete jurisdictional, tax, securities, consumer-protection, and privacy
  review before announcing launch terms.
