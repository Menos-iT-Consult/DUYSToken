import type { Metadata } from "next";
import { PublicDocumentLayout } from "../../components/public-document-layout";

export const metadata: Metadata = {
  title: "Whitepaper",
  description: "Discussion draft describing the DUYS community rewards platform and token."
};

export default function WhitepaperPage() {
  return (
    <PublicDocumentLayout
      active="whitepaper"
      title="DUYS Whitepaper"
      description="An overview of the DUYS community rewards platform, its server-tracked reward model, and the DUYS token."
    >
      <section>
        <h2>Executive summary</h2>
        <p>
          DUYS is a community rewards platform. Its web and mobile experiences
          let members track rewards from timed sessions, eligible community
          activities, referrals, and rewarded ads. Eligible balances may be
          claimed as DUYS on BNB Smart Chain after claim controls are enabled.
        </p>
        <p>
          “Mining” means scheduled reward accounting by the service. It is not
          proof-of-work, does not mine a blockchain on a member&apos;s device,
          and does not secure BNB Smart Chain consensus.
        </p>
      </section>

      <section>
        <h2>How the platform works</h2>
        <ul>
          <li>Members create an account and complete onboarding.</li>
          <li>Timed reward sessions and eligible activities are recorded by the server.</li>
          <li>Balances remain in the platform ledger until they meet claim requirements.</li>
          <li>When claims are enabled, a verified balance can be authorized and transferred on-chain.</li>
        </ul>
        <p>
          Seed settings currently define a 24-hour session and a base rate of
          1 DUYS per hour. An early restart is available after 12 hours and
          credits elapsed session time; a normal end-of-session claim credits
          the configured session duration. Rates and session settings are
          configurable, not guaranteed terms.
        </p>
      </section>

      <section>
        <h2>Rewards and community participation</h2>
        <p>
          The seeded rate halves each time the platform&apos;s off-chain
          <code> totalMined </code> counter reaches another 100 million DUYS.
          The counter is not an on-chain supply oracle. Seeded referral values
          are a 5 DUYS new-member bonus and a 10% referrer rate. Rewarded ads
          start at 0.5 DUYS per verified event, with session limits and
          cooldowns. Task rewards are configured by administrators.
        </p>
        <p>
          Eligibility, program rules, anti-abuse checks, and platform
          availability apply. Matching a submitted task URL does not
          independently prove that a social action occurred. Reward settings
          may change under published program terms.
        </p>
      </section>

      <section>
        <h2>Token and claims</h2>
        <p>
          The DUYS Token contract defines 18 decimals and a maximum supply of
          1,000,000,000 DUYS. At deployment, that full supply is minted to the
          configured treasury. There is no later mint function; holders can
          burn tokens.
        </p>
        <p>
          A separate claim contract must be funded by the treasury. It checks
          server-signed EIP-712 authorizations, claimant addresses, nonces, and
          deadlines before transferring tokens. A valid signature cannot
          transfer tokens that the contract does not hold.
        </p>
        <p>
          Claims are disabled by default in the seeded configuration. Current
          seed settings require approved KYC, a verified wallet, and a minimum
          claim of 10 DUYS. Final launch configuration may differ.
        </p>
      </section>

      <section>
        <h2>Security, privacy, and risks</h2>
        <p>
          The platform uses server-side reward records and eligibility checks.
          KYC screening may flag cases, but an authorized human reviewer makes
          the final decision. Sensitive identity evidence is intended for
          private storage with configured retention. These controls do not
          remove software, operational, key-management, smart-contract, or
          privacy risks.
        </p>
        <p>
          A platform balance is not an on-chain token until a claim succeeds.
          Outages, fraud, changing rules, regulatory action, or insufficient
          reserves can affect access to rewards or claims.
        </p>
      </section>

      <section>
        <h2>Planning documents</h2>
        <p>
          The <a href="/roadmap">roadmap</a> and
          <a href="/tokenomics"> tokenomics proposal</a> are discussion drafts.
          The project has not implemented staking, governance, or token payment
          utility, and this document promises no listing, liquidity, price, or
          return.
        </p>
      </section>
    </PublicDocumentLayout>
  );
}
