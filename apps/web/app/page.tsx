import Link from "next/link";
import { SiteIcon } from "../components/page-ui";
import { getSystemConfig } from "../lib/system-config";

export const dynamic = "force-dynamic";

function availability(value: boolean | undefined) {
  if (value === undefined) return "Status unavailable";
  return value ? "Available" : "Currently paused";
}

export default async function HomePage() {
  const config = await getSystemConfig();

  return (
    <>
      <section className="hero" id="about">
        <div className="hero-copy">
          <span className="eyebrow"><span className="pulse-dot" /> Community rewards, transparently tracked</span>
          <h1>Make your time<br />count together.</h1>
          <p className="hero-lede">
            A companion space to follow your $DUYS community rewards, account
            verification and claim readiness.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" href="/dashboard">Open dashboard</Link>
            <Link className="button button-secondary" href="/leaderboards">Explore community</Link>
          </div>
          <p className="hero-footnote">No on-device mining. Sessions and rewards are tracked and verified server-side.</p>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit orbit-three" />
          <div className="coin-mark"><span>$</span><b>DUYS</b></div>
          <div className="orbit-label orbit-label-top">COMMUNITY<br />POWERED</div>
          <div className="orbit-label orbit-label-bottom">TRACKED<br />SERVER-SIDE</div>
        </div>
      </section>

      <section className="section-block" id="how-it-works">
        <div className="section-heading">
          <div><span className="eyebrow">How DUYS works</span><h2>Community activity, recorded by the service.</h2></div>
          <p>DUYS rewards and account status are handled by the service, with eligibility checked on the server.</p>
        </div>
        <div className="feature-grid">
          <article className="feature-card">
            <span className="feature-icon icon-purple"><SiteIcon name="server" /></span><span className="card-kicker">01 / SERVER TRACKING</span>
            <h3>Rewards dashboard</h3><p>Account activity and reward balances are read from server records, not generated on your device.</p>
          </article>
          <article className="feature-card">
            <span className="feature-icon icon-green"><SiteIcon name="shield" /></span><span className="card-kicker">02 / IDENTITY REVIEW</span>
            <h3>Human-reviewed KYC</h3><p>Identity checks support account verification. Automated screening can flag cases, but a human reviewer makes the final decision.</p>
          </article>
          <article className="feature-card">
            <span className="feature-icon icon-orange"><SiteIcon name="community" /></span><span className="card-kicker">03 / COMMUNITY</span>
            <h3>Referrals and tasks</h3><p>Referral attribution and administrator-published task rewards are governed by server-side rules.</p>
          </article>
        </div>
      </section>

      <section className="section-block project-details" id="project-details">
        <div className="section-heading">
          <div><span className="eyebrow">Project information</span><h2>Official details belong to the project team.</h2></div>
          <p>Unpublished tokenomics, roadmap milestones and whitepaper content are intentionally not invented here.</p>
        </div>
        <div className="feature-grid">
          <article className="feature-card">
            <span className="card-kicker">TOKENOMICS</span>
            <h3>Official token details</h3>
            <p>Tokenomics information will be added after the project team publishes and verifies the details.</p>
          </article>
          <article className="feature-card">
            <span className="card-kicker">ROADMAP</span>
            <h3>Project milestones</h3>
            <p>No roadmap commitments are published on this site yet.</p>
          </article>
          <article className="feature-card">
            <span className="card-kicker">WHITEPAPER</span>
            <h3>Project documentation</h3>
            <p>The whitepaper will be linked here once an official version is provided.</p>
          </article>
        </div>
      </section>

      <section className="status-banner" id="project-status">
        <div className="status-banner-copy">
          <span className="eyebrow">Platform status</span><h2>Rewards are governed by the server.</h2>
          <p>Availability, eligibility and reward rules can change. Current platform settings are checked server-side; nothing on this site guarantees a token amount or payout.</p>
        </div>
        <div className="status-items">
          <div className="status-item"><span className={`status-indicator ${config.ads_enabled === undefined ? "status-unknown" : config.ads_enabled ? "" : "status-off"}`} /><div><span>Rewarded ads</span><strong>{availability(config.ads_enabled)}</strong></div></div>
          <div className="status-item"><span className={`status-indicator ${config.tge_claim_enabled === undefined ? "status-unknown" : config.tge_claim_enabled ? "" : "status-off"}`} /><div><span>On-chain claims</span><strong>{availability(config.tge_claim_enabled)}</strong></div></div>
          <div className="status-item"><span className={`status-indicator ${config.maintenance_mode === undefined ? "status-unknown" : config.maintenance_mode ? "status-off" : ""}`} /><div><span>Service mode</span><strong>{config.maintenance_mode === undefined ? "Status unavailable" : config.maintenance_mode ? "Maintenance" : "Operational"}</strong></div></div>
        </div>
      </section>

      <section className="disclosure">
        <span className="disclosure-mark"><SiteIcon name="info" /></span>
        <p><strong>Rewards disclosure.</strong> $DUYS rewards are calculated, verified and recorded by the server according to current system configuration and applicable eligibility checks. This site does not mine cryptocurrency on your device. Displayed rewards are not a promise of value, and claims may require additional verification or remain unavailable.</p>
      </section>
    </>
  );
}
