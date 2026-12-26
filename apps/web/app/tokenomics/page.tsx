import type { Metadata } from "next";
import { PublicDocumentLayout } from "../../components/public-document-layout";
import { getSystemConfig } from "../../lib/system-config";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Tokenomics",
  description: "DUYS supply, proposed allocation, and platform reward limits."
};

const TOTAL_SUPPLY = 1_000_000_000;

const allocationDetails = [
  { key: "community_rewards", name: "Community rewards", purpose: "Mining sessions, referrals, tasks, and rewarded ads" },
  { key: "ecosystem_growth", name: "Ecosystem growth", purpose: "Grants, partnerships, and community programs" },
  { key: "liquidity_provision", name: "Liquidity", purpose: "Liquidity support, subject to review" },
  { key: "treasury_reserve", name: "Treasury reserve", purpose: "Operations, audits, and contingency" },
  { key: "core_contributors", name: "Core contributors", purpose: "Contributor compensation" },
  { key: "advisors", name: "Advisors", purpose: "Documented advisory services" },
  { key: "launch_distribution", name: "Launch distribution", purpose: "Community launch programs" }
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
  const communityRewardCap = config.community_reward_cap_duys ?? 550_000_000;
  const claimBudgetCap = config.claim_budget_cap_duys ?? 550_000_000;

  return (
    <PublicDocumentLayout
      active="tokenomics"
      title="DUYS Tokenomics"
      description="Supply, proposed allocation, and the limits on reward issuance."
    >
      <section>
        <h2>Supply at a glance</h2>
        <div className="metric-grid tokenomics-summary">
          <article className="metric-card">
            <span>Maximum supply</span>
            <strong>1B DUYS</strong>
            <small>18 decimals · no further minting</small>
          </article>
          <article className="metric-card">
            <span>Community allocation</span>
            <strong>{allocations.community_rewards}%</strong>
            <small>{Math.round(TOTAL_SUPPLY * allocations.community_rewards / 100).toLocaleString("en-US")} DUYS proposed</small>
          </article>
          <article className="metric-card">
            <span>Lifetime reward cap</span>
            <strong>{communityRewardCap.toLocaleString("en-US")}</strong>
            <small>DUYS earned on the platform</small>
          </article>
        </div>
        <p>The full supply is minted to the treasury. The allocation below is a proposal, not a separate on-chain distribution.</p>
      </section>

      <section>
        <h2>Proposed allocation</h2>
        <div className="public-document-table-wrap">
          <table className="public-document-table">
            <thead><tr><th>Allocation</th><th>Share</th><th>DUYS</th><th>Purpose</th></tr></thead>
            <tbody>
              {rows.map((allocation) => (
                <tr key={allocation.name}>
                  <th scope="row">{allocation.name}</th>
                  <td>{allocation.share}%</td>
                  <td>{allocation.amount.toLocaleString("en-US")}</td>
                  <td>{allocation.purpose}</td>
                </tr>
              ))}
              <tr className="public-document-total">
                <th scope="row">Total</th>
                <td>{totalPercentage}%</td>
                <td>{totalAmount.toLocaleString("en-US")}</td>
                <td>Proposed distribution</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>These percentages are editable proposals. They do not move, lock, or vest tokens.</p>
      </section>

      <section>
        <h2>Proposed release schedule</h2>
        <ul>
          <li><strong>Ecosystem:</strong> {config.tokenomics_ecosystem_vesting_months ?? 48} months.</li>
          <li><strong>Liquidity:</strong> {config.tokenomics_liquidity_lock_months
            ? `${config.tokenomics_liquidity_lock_months} months locked`
            : "No lock period set"}.</li>
          <li><strong>Treasury:</strong> {config.tokenomics_treasury_release_months
            ? `${config.tokenomics_treasury_release_months}-month release`
            : "No release schedule set"}.</li>
          <li><strong>Contributors:</strong> {config.tokenomics_contributor_cliff_months ?? 12}-month cliff, then {config.tokenomics_contributor_vesting_months ?? 36} months of vesting.</li>
          <li><strong>Advisors:</strong> {config.tokenomics_advisor_cliff_months ?? 6}-month cliff, then {config.tokenomics_advisor_vesting_months ?? 18} months of vesting.</li>
          <li><strong>Launch:</strong> {config.tokenomics_launch_unlock_percent ?? 0}% proposed immediate unlock.</li>
          <li><strong>Reporting:</strong> {config.tokenomics_reporting_interval_days
            ? `A report every ${config.tokenomics_reporting_interval_days} days is proposed`
            : "No reporting schedule set"}.</li>
        </ul>
        <p>These are planning settings only; the token contract does not enforce release schedules.</p>
      </section>

      <section className="public-document-warning">
        <h2>Reward limits</h2>
        <div className="detail-list">
          <div className="detail-row"><span>Community reward cap</span><strong>{communityRewardCap.toLocaleString("en-US")} DUYS</strong></div>
          <div className="detail-row"><span>Claim authorization cap</span><strong>{claimBudgetCap.toLocaleString("en-US")} DUYS</strong></div>
        </div>
        <p>The platform enforces both caps. The claim cap does not adjust automatically when contract funding changes, so it must remain within the verified funded balance.</p>
      </section>
    </PublicDocumentLayout>
  );
}
