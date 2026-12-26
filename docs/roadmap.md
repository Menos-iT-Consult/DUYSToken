# DUYS Roadmap

**Discussion draft v0.1 — milestone-based, not date-based**

This roadmap distinguishes repository capabilities from deployment status.
The codebase includes the features described below, but this document does not
claim that production infrastructure, a public testnet deployment, or a
mainnet launch is complete.

## Phase 0 — Platform foundation

**Repository status: core flows and configurable reward caps are implemented;
deployment and operational status must be verified.**

- Web and Expo mobile account experiences.
- Account authentication, onboarding, referrals, and leaderboards.
- Server-tracked timed reward sessions, task rewards, and rewarded-ad events.
- Admin-managed runtime controls and reward/task configuration.
- KYC workflow with consent handling, private evidence storage support, and
  human final review.
- DUYS ERC-20 and signed-claim contracts, deployment scripts, and contract
  tests.

**Exit evidence:** reproducible deployments, monitored production services,
recovery procedures, privacy and retention procedures, and tested account and
reward reconciliation.

## Phase 1 — Private beta and reward controls

**Proposed next focus.**

- Verify and monitor the configurable lifetime reward cap against the approved
  community allocation and actual claim-pool funding.
- Reconcile platform reward liabilities, verified balances, pending balances,
  treasury reserves, and the live on-chain claim-contract balance.
- Add operational dashboards and alerts for claim failures, duplicate events,
  unusual reward patterns, and depleted reserves.
- Test session, referral, task, ad, KYC, and claim edge cases with controlled
  accounts; document moderation and appeal procedures.
- Finalize member-facing reward terms, eligibility rules, and support
  processes.

**Exit gate:** reward accounting reconciles end-to-end, abuse controls have
been exercised, and the beta's privacy, support, and incident processes are
ready.

## Phase 2 — BSC testnet validation

- Deploy the token and claim contracts to the selected BSC test network.
- Exercise treasury funding, claim signing, wallet verification, nonce and
  deadline failures, pause/unpause, and recovery procedures.
- Test the member experience from reward accrual through successful on-chain
  transfer, including underfunded and rejected claims.
- Publish verified testnet addresses and deployment details when available.

**Exit gate:** deployment and integration tests pass on the chosen network;
contract addresses, signer controls, and treasury balances are independently
verified.

## Phase 3 — Independent review and mainnet readiness

- Complete independent smart-contract security review and resolve findings.
- Complete production threat modeling, infrastructure and key-management
  review, load testing, and incident-response exercises.
- Establish treasury and signer custody with documented access controls and
  separation of duties.
- Approve the token allocation, release policy, jurisdictional restrictions,
  privacy disclosures, and member terms.
- Verify that the community reward cap and aggregate claim liabilities fit
  within the approved allocation and funded reserve.

**Mainnet gate:** no mainnet deployment or claims until security, legal,
treasury, privacy, and operational reviews are approved. The deployment
repository has an explicit mainnet approval guard; setting its approval flag
is not a substitute for completing those reviews.

## Phase 4 — Controlled launch

- Enable claims only after a funded claim pool, production signer, verified
  wallet flow, and approved KYC policy are in place.
- Start with documented eligibility and conservative operational limits.
- Publish contract addresses, token allocation disclosures, claim instructions,
  and a process for reporting issues.
- Monitor reward liabilities and reserves; pause claims if reconciliations or
  security controls fail.

**Exit gate:** stable operations, transparent reconciliation, and a demonstrated
ability to pause and safely resume the claim process.

## Phase 5 — Ecosystem development

**Exploratory; requires separate product and governance decisions.**

- Evaluate integrations and utility based on demonstrated member needs.
- Consider public analytics and community feedback mechanisms.
- Assess governance or additional token utility only after security, legal,
  operational, and participation models are designed.

No staking, governance, payment utility, exchange listing, or market-liquidity
commitment is implied by this roadmap.
