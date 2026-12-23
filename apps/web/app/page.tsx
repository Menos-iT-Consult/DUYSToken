import Link from "next/link";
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
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow"><span className="pulse-dot" /> Community rewards, transparently tracked</span>
          <h1>Make your time<br />count together.</h1>
          <p className="hero-lede">
            A companion space to follow your $DUYS community rewards, account
            verification and claim readiness.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" href="/dashboard">Open dashboard <span aria-hidden="true">↗</span></Link>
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

      <section className="section-block">
        <div className="section-heading">
          <div><span className="eyebrow">Your companion space</span><h2>One place to stay in the loop.</h2></div>
          <p>Follow your account journey and the community, with clear checkpoints along the way.</p>
        </div>
        <div className="feature-grid">
          <Link className="feature-card" href="/dashboard">
            <span className="feature-icon icon-purple">◈</span><span className="card-kicker">01 / YOUR ACCOUNT</span>
            <h3>Rewards dashboard</h3><p>Review your tracked balance, session information and account status.</p><span className="card-arrow">Explore dashboard ↗</span>
          </Link>
          <Link className="feature-card" href="/kyc">
            <span className="feature-icon icon-green">◎</span><span className="card-kicker">02 / GET VERIFIED</span>
            <h3>Verification journey</h3><p>Understand the identity verification steps used to prepare an account for claims.</p><span className="card-arrow">View KYC guide ↗</span>
          </Link>
          <Link className="feature-card" href="/referrals">
            <span className="feature-icon icon-orange">↗</span><span className="card-kicker">03 / GROW TOGETHER</span>
            <h3>Community referrals</h3><p>Find your referral tools and see how rewards are handled by the platform.</p><span className="card-arrow">Explore referrals ↗</span>
          </Link>
        </div>
      </section>

      <section className="status-banner">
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
        <span className="disclosure-mark">i</span>
        <p><strong>Rewards disclosure.</strong> $DUYS rewards are calculated, verified and recorded by the server according to current system configuration and applicable eligibility checks. This site does not mine cryptocurrency on your device. Displayed rewards are not a promise of value, and claims may require additional verification or remain unavailable.</p>
      </section>
    </>
  );
}
