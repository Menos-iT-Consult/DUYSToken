import type { Metadata } from "next";
import { PublicDocumentLayout } from "../../components/public-document-layout";

export const metadata: Metadata = {
  title: "Roadmap",
  description: "Milestone-based discussion roadmap for the DUYS platform."
};

const phases = [
  {
    title: "Phase 0 — Platform foundation",
    status: "Repository capabilities",
    description: "The codebase includes the core account and rewards experience:",
    items: [
      "Web and Expo mobile account experiences, onboarding, referrals, and leaderboards.",
      "Server-tracked reward sessions, task rewards, and rewarded-ad events.",
      "Admin-managed platform controls and a KYC workflow with human final review.",
      "DUYS ERC-20 and signed-claim contracts, deployment scripts, and contract tests."
    ],
    gate: "Verify production deployments, monitoring, recovery procedures, privacy operations, and reward reconciliation."
  },
  {
    title: "Phase 1 — Private beta and reward controls",
    status: "Proposed next focus",
    description: "Harden reward accounting and member operations before expanding access:",
    items: [
      "Enforce lifetime reward caps against the approved community allocation and claim-pool funding.",
      "Reconcile pending, verified, and claimed rewards with treasury and contract reserves.",
      "Add alerts for claim failures, duplicate events, unusual activity, and low reserves.",
      "Exercise abuse controls and finalize member-facing rules, support, and appeals."
    ],
    gate: "Reward liabilities reconcile end-to-end and beta support, privacy, and incident procedures are ready."
  },
  {
    title: "Phase 2 — BSC testnet validation",
    status: "Planned",
    description: "Validate the complete member-to-chain flow on the selected test network:",
    items: [
      "Deploy token and claim contracts and publish verified testnet addresses.",
      "Test treasury funding, signatures, wallet checks, nonces, deadlines, and pause/recovery.",
      "Test successful, rejected, and underfunded claims from the member experience."
    ],
    gate: "Deployment, integration, signer, and treasury checks pass on the chosen network."
  },
  {
    title: "Phase 3 — Independent review and mainnet readiness",
    status: "Release gate",
    description: "Complete the reviews and controls required before any mainnet release:",
    items: [
      "Obtain an independent smart-contract security review and resolve findings.",
      "Review infrastructure, key custody, load handling, and incident response.",
      "Approve token allocations, vesting, jurisdictional rules, privacy disclosures, and member terms.",
      "Verify that total liabilities fit the approved allocation and funded reserve."
    ],
    gate: "No mainnet deployment or claims until security, legal, treasury, privacy, and operational approvals are complete."
  },
  {
    title: "Phase 4 — Controlled launch",
    status: "Gated",
    description: "If approved, launch with conservative, observable claim operations:",
    items: [
      "Enable claims only with funded reserves, production signer controls, wallet verification, and approved KYC policy.",
      "Publish contract addresses, claim instructions, eligibility rules, and issue-reporting channels.",
      "Monitor liabilities and reserves; pause claims if reconciliation or security checks fail."
    ],
    gate: "Demonstrate stable operations and safe pause/resume procedures."
  },
  {
    title: "Phase 5 — Ecosystem development",
    status: "Exploratory",
    description: "Evaluate future capabilities based on member needs and completed reviews:",
    items: [
      "Explore integrations and publish useful community analytics.",
      "Assess governance or additional token utility only after separate product, security, and legal design."
    ],
    gate: "No staking, governance, payment utility, exchange listing, or liquidity commitment is implied."
  }
];

export default function RoadmapPage() {
  return (
    <PublicDocumentLayout
      active="roadmap"
      title="DUYS Roadmap"
      description="A milestone-based plan. Phases are proposals, not delivery dates or launch guarantees."
    >
      <p className="public-document-lede">
        The repository contains application and contract code, but this roadmap
        does not claim that production infrastructure, a public testnet
        deployment, or a mainnet launch is complete.
      </p>
      <div className="roadmap-phases">
        {phases.map((phase) => (
          <section className="roadmap-phase" key={phase.title}>
            <div className="roadmap-phase-heading">
              <h2>{phase.title}</h2>
              <span>{phase.status}</span>
            </div>
            <p>{phase.description}</p>
            <ul>{phase.items.map((item) => <li key={item}>{item}</li>)}</ul>
            <p className="roadmap-gate"><strong>Exit gate:</strong> {phase.gate}</p>
          </section>
        ))}
      </div>
    </PublicDocumentLayout>
  );
}
