import type { Metadata } from "next";
import { PublicDocumentLayout } from "../../components/public-document-layout";
import { getSystemConfig } from "../../lib/system-config";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Tokenomics",
  description: "Current DUYS token contract facts and a proposed allocation for discussion."
};

const TOTAL_SUPPLY = 1_000_000_000;

const allocationDetails = [
  { key: "community_rewards", name: "Community rewards and engagement", purpose: "Sessions, referrals, eligible tasks, and rewarded-ad incentives" },
  { key: "ecosystem_growth", name: "Ecosystem growth and partnerships", purpose: "Integrations, grants, community programs, and ecosystem development" },
  { key: "liquidity_provision", name: "Liquidity provision", purpose: "Staged liquidity support, subject to market and legal review" },
  { key: "treasury_reserve", name: "Treasury and contingency reserve", purpose: "Audits, infrastructure, compliance, and exceptional operating needs" },
  { key: "core_contributors", name: "Core contributors", purpose: "Contributor compensation, subject to vesting" },
  { key: "advisors", name: "Advisors", purpose: "Documented advisory services, subject to vesting" },
  { key: "launch_distribution", name: "Launch and community distribution", purpose: "A limited launch campaign under published eligibility rules" }
] as const;

export default async function TokenomicsPage() {
  const config = await getSystemConfig();
  const allocations = config.tokenomics_allocation_percentages ?? {
    community_rewards: 55,
    ecosystem_growth: 12,
    liquidity_provision: 10,
    treasury_reserve: 10,
    core_contributors: 8,
    advisors: 3,
    launch_distribution: 2
  };
  const rows = allocationDetails.map((details) => ({
    ...details,
    share: allocations[details.key],
    amount: Math.round(TOTAL_SUPPLY * allocations[details.key] / 100)
  }));
  const totalPercentage = rows.reduce((total, row) => total + row.share, 0);
  const totalAmount = rows.reduce((total, row) => total + row.amount, 0);
  const ecosystemVestingMonths = config.tokenomics_ecosystem_vesting_months ?? 48;
  const liquidityLockMonths = config.tokenomics_liquidity_lock_months ?? 0;
  const treasuryReleaseMonths = config.tokenomics_treasury_release_months ?? 0;
  const contributorCliffMonths = config.tokenomics_contributor_cliff_months ?? 12;
  const contributorVestingMonths = config.tokenomics_contributor_vesting_months ?? 36;
  const advisorCliffMonths = config.tokenomics_advisor_cliff_months ?? 6;
  const advisorVestingMonths = config.tokenomics_advisor_vesting_months ?? 18;
  const launchUnlockPercent = config.tokenomics_launch_unlock_percent ?? 0;
  const reportingIntervalDays = config.tokenomics_reporting_interval_days ?? 0;
  const communityRewardCap = config.community_reward_cap_duys ?? 550_000_000;
  const claimBudgetCap = config.claim_budget_cap_duys ?? 550_000_000;

  return (
    <PublicDocumentLayout
      active="tokenomics"
      title="DUYS Tokenomics"
      description="Current contract facts alongside a proposed treasury allocation for community discussion."
    >
      <section>
        <h2>Current contract facts</h2>
        <div className="public-document-table-wrap">
          <table className="public-document-table">
            <tbody>
              <tr><th scope="row">Token</th><td>DUYS Token (DUYS), 18 decimals</td></tr>
              <tr><th scope="row">Initial / maximum supply</th><td>1,000,000,000 DUYS</td></tr>
              <tr><th scope="row">Initial recipient</th><td>Treasury address supplied at deployment</td></tr>
              <tr><th scope="row">Minting after deployment</th><td>No mint function</td></tr>
              <tr><th scope="row">Burns</th><td>Holders can burn; actual supply can decrease</td></tr>
              <tr><th scope="row">Transfer tax / rebase</th><td>None implemented</td></tr>
              <tr><th scope="row">Claims</th><td>Separate funded contract using server-signed EIP-712 authorizations</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The contract mints the full supply to the treasury. The allocation
          below is only a proposal; it is not currently encoded as separate
          balances, vesting contracts, or on-chain spending limits.
        </p>
      </section>

      <section>
        <h2>Proposed allocation</h2>
        <div className="public-document-table-wrap">
          <table className="public-document-table">
            <thead><tr><th>Allocation</th><th>Share</th><th>DUYS</th><th>Proposed purpose</th></tr></thead>
            <tbody>
              {rows.map((allocation) => (
                <tr key={allocation.name}>
                  <th scope="row">{allocation.name}</th>
                  <td>{allocation.share}%</td>
                  <td>{allocation.amount.toLocaleString("en-US")}</td>
                  <td>{allocation.purpose}</td>
                </tr>
              ))}
              <tr className="public-document-total"><th scope="row">Total</th><td>{totalPercentage}%</td><td>{totalAmount.toLocaleString("en-US")}</td><td>Proposed distribution</td></tr>
            </tbody>
          </table>
        </div>
        <p>Percentages, recipients, custodians, eligibility, and final terms all require project approval. Admin-configured values are proposals and do not move or lock tokens.</p>
      </section>

      <section>
        <h2>Proposed release controls</h2>
        <ul>
          <li><strong>Community rewards:</strong> earned under published rules and capped at {communityRewardCap.toLocaleString("en-US")} DUYS by an enforceable lifetime limit.</li>
          <li><strong>Ecosystem:</strong> milestone-based grants with public reporting; a {ecosystemVestingMonths}-month release period is proposed.</li>
          <li><strong>Liquidity:</strong> {liquidityLockMonths > 0 ? `a ${liquidityLockMonths}-month proposed lock` : "no lock term is currently configured"}; any lock should be independently verifiable.</li>
          <li><strong>Treasury:</strong> {treasuryReleaseMonths > 0 ? `a ${treasuryReleaseMonths}-month proposed release period` : "no release schedule is currently configured"}; multisignature custody and documented withdrawal approvals are proposed.</li>
          <li><strong>Core contributors:</strong> proposed {contributorCliffMonths}-month cliff, followed by {contributorVestingMonths} months of monthly vesting.</li>
          <li><strong>Advisors:</strong> proposed {advisorCliffMonths}-month cliff, followed by {advisorVestingMonths} months of monthly vesting tied to written agreements.</li>
          <li><strong>Launch distribution:</strong> {launchUnlockPercent}% proposed immediate unlock; eligibility, exclusions, claim window, and anti-abuse rules must be published before distribution.</li>
        </ul>
        <p>
          Super administrators can edit these proposal values in the
          dashboard. They are public disclosure settings only; vesting and
          releases are not enforced on-chain.
        </p>
      </section>

      <section>
        <h2>Reward settings in the codebase</h2>
        <div className="public-document-table-wrap">
          <table className="public-document-table">
            <thead><tr><th>Setting</th><th>Seed value</th><th>Notes</th></tr></thead>
            <tbody>
              <tr><th scope="row">Base session rate</th><td>1 DUYS/hour</td><td>Configurable off-chain rate</td></tr>
              <tr><th scope="row">Session duration</th><td>24 hours</td><td>Configurable</td></tr>
              <tr><th scope="row">Early restart</th><td>12 hours</td><td>Restart credits elapsed session time</td></tr>
              <tr><th scope="row">Halving threshold</th><td>100,000,000 DUYS</td><td>Uses platform totalMined, not chain supply</td></tr>
              <tr><th scope="row">Halving multiplier</th><td>0.5</td><td>Applied at each calculated epoch</td></tr>
              <tr><th scope="row">New-member referral</th><td>5 DUYS</td><td>One-time seeded value</td></tr>
              <tr><th scope="row">Referrer rate</th><td>10%</td><td>Fraction of the new-member bonus</td></tr>
              <tr><th scope="row">Rewarded ad</th><td>0.5 DUYS/event</td><td>Configurable, initially follows halving</td></tr>
              <tr><th scope="row">Ads per session / cooldown</th><td>10 / 60 seconds</td><td>Seeded maximum and delay</td></tr>
            </tbody>
          </table>
        </div>
        <p>Task reward values are administrator-managed. Seed values can change and are not immutable token-contract parameters.</p>
      </section>

      <section className="public-document-warning">
        <h2>Supply and liability must be reconciled before claims</h2>
        <div className="detail-list">
          <div className="detail-row"><span>Community reward lifetime cap</span><strong>{communityRewardCap.toLocaleString("en-US")} DUYS</strong></div>
          <div className="detail-row"><span>Cumulative signed-claim authorization cap</span><strong>{claimBudgetCap.toLocaleString("en-US")} DUYS</strong></div>
        </div>
        <p>
          The on-chain maximum does not automatically cap rewards recorded by
          the application. Reward totals and halving are off-chain, and the
          claim contract can transfer only tokens deposited into it.
        </p>
        <p>
          Before mainnet claims, the project must enforce lifetime caps,
          reconcile pending, verified, and claimed balances to approved
          allocations, ensure liabilities fit funded reserves, and define what
          happens when a reward budget is exhausted. The application currently
          enforces the configured community reward cap for new reward credits
          and the configured claim authorization cap for new signatures.
        </p>
        <p>
          The claim authorization cap limits total signatures prepared by the
          platform. It is not a live check of the claim contract&apos;s token
          balance; administrators must keep it at or below independently
          verified funded reserves.
        </p>
      </section>

      <section>
        <h2>Reporting cadence</h2>
        <p>
          {reportingIntervalDays > 0
            ? `A public treasury and reward report every ${reportingIntervalDays} days is proposed.`
            : "No public treasury and reward reporting cadence is currently configured."}
          {" "}This is a proposal setting, not an automated report or proof of reserves.
        </p>
      </section>

      <section>
        <h2>Utility and market policy</h2>
        <p>
          The current code supports reward accounting and signed ERC-20 claims.
          It does not implement staking, governance, fee sharing, or required
          token use for platform access. No exchange listing, price, liquidity
          depth, yield, or return is guaranteed.
        </p>
      </section>
    </PublicDocumentLayout>
  );
}
