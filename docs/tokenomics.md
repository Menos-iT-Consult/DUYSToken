# DUYS Tokenomics

**Discussion draft — proposed allocation, not an approved distribution**

## Supply

| Parameter | Current implementation |
| --- | --- |
| Token | DUYS Token (DUYS) |
| Network | BNB Smart Chain |
| Decimals | 18 |
| Maximum supply | 1,000,000,000 DUYS |
| Initial recipient | Treasury |
| Further minting | None |

The full supply is minted to the treasury. The allocation below is a proposal;
it is not encoded as separate on-chain balances or vesting contracts.

## Proposed allocation

| Allocation | Share | DUYS |
| --- | ---: | ---: |
| Community rewards | 55% | 550,000,000 |
| Ecosystem growth | 12% | 120,000,000 |
| Liquidity | 10% | 100,000,000 |
| Treasury reserve | 10% | 100,000,000 |
| Core contributors | 8% | 80,000,000 |
| Advisors | 3% | 30,000,000 |
| Launch distribution | 2% | 20,000,000 |
| **Total** | **100%** | **1,000,000,000** |

The super-admin settings control the public proposal shown on the website.
Changing them does not transfer, lock, or vest tokens.

## Proposed release schedule

- Ecosystem: 48 months.
- Core contributors: 12-month cliff, then 36 months of vesting.
- Advisors: 6-month cliff, then 18 months of vesting.
- Liquidity lock, treasury release, launch unlock, and reporting cadence:
  configurable proposals; zero means no schedule is set.

These terms remain proposals and are not enforced by the token contract.

## Reward limits

- The configurable lifetime community reward cap applies to session, referral,
  ad, and task rewards. Its seeded value is 550,000,000 DUYS.
- The cumulative claim authorization cap applies before new claim signatures
  are prepared. Its seeded value is 550,000,000 DUYS.
- The claim cap does not track contract funding automatically. Keep it within
  the independently verified funded balance.

The admin dashboard provides a read-only view of the claim contract balance
and total claimed. This does not reserve tokens or replace treasury
reconciliation. Reward accounting remains off-chain; the claim contract can
transfer only its funded balance.

## Decisions before approval

Approve the allocation, recipients, custodians, vesting enforcement, and
treasury reporting policy before treating this proposal as final. No staking,
governance, market price, yield, or exchange listing is promised.
