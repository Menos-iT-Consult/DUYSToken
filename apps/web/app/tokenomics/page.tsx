import type { Metadata } from "next";
import { PublicDocumentLayout } from "../../components/public-document-layout";

export const metadata: Metadata = {
  title: "Tokenomics",
  description: "Current DUYS token contract facts and a proposed allocation for discussion."
};

const allocations = [
  { name: "Community rewards and engagement", share: "55%", amount: "550,000,000", purpose: "Sessions, referrals, eligible tasks, and rewarded-ad incentives" },
  { name: "Ecosystem growth and partnerships", share: "12%", amount: "120,000,000", purpose: "Integrations, grants, community programs, and ecosystem development" },
  { name: "Liquidity provision", share: "10%", amount: "100,000,000", purpose: "Staged liquidity support, subject to market and legal review" },
  { name: "Treasury and contingency reserve", share: "10%", amount: "100,000,000", purpose: "Audits, infrastructure, compliance, and exceptional operating needs" },
  { name: "Core contributors", share: "8%", amount: "80,000,000", purpose: "Contributor compensation, subject to vesting" },
  { name: "Advisors", share: "3%", amount: "30,000,000", purpose: "Documented advisory services, subject to vesting" },
  { name: "Launch and community distribution", share: "2%", amount: "20,000,000", purpose: "A limited launch campaign under published eligibility rules" }
];

export default function TokenomicsPage() {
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
              {allocations.map((allocation) => (
                <tr key={allocation.name}>
                  <th scope="row">{allocation.name}</th>
                  <td>{allocation.share}</td>
                  <td>{allocation.amount}</td>
                  <td>{allocation.purpose}</td>
                </tr>
              ))}
              <tr className="public-document-total"><th scope="row">Total</th><td>100%</td><td>1,000,000,000</td><td>Proposed distribution</td></tr>
            </tbody>
          </table>
        </div>
        <p>Percentages, recipients, custodians, eligibility, and final terms all require project approval.</p>
      </section>

      <section>
        <h2>Proposed release controls</h2>
        <ul>
          <li><strong>Community rewards:</strong> earned under published rules and capped at 550,000,000 DUYS by an enforceable lifetime limit.</li>
          <li><strong>Ecosystem:</strong> milestone-based grants with public reporting; a 48-month release period is proposed.</li>
          <li><strong>Liquidity:</strong> staged only after market, legal, and custody reviews; any lock should be independently verifiable.</li>
          <li><strong>Treasury:</strong> multisignature custody and documented withdrawal approvals are proposed.</li>
          <li><strong>Core contributors:</strong> proposed 12-month cliff, followed by 36 months of monthly vesting.</li>
          <li><strong>Advisors:</strong> proposed 6-month cliff, followed by 18 months of monthly vesting tied to written agreements.</li>
          <li><strong>Launch distribution:</strong> eligibility, exclusions, claim window, and anti-abuse rules must be published before distribution.</li>
        </ul>
        <p>Vesting and these release controls are not currently enforced on-chain.</p>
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
        <p>
          The on-chain maximum does not automatically cap rewards recorded by
          the application. Reward totals and halving are off-chain, and the
          claim contract can transfer only tokens deposited into it.
        </p>
        <p>
          Before mainnet claims, the project must enforce lifetime caps,
          reconcile pending, verified, and claimed balances to approved
          allocations, ensure liabilities fit funded reserves, and define what
          happens when a reward budget is exhausted. The current code does not
          establish this cap policy.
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
