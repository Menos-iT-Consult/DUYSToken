"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { EmptyState, Panel, RewardsDisclosure } from "./page-ui";
import { MiningTaskBoard } from "./mining-task-board";
import { dispatchToast } from "./toast";
import { VerifiedBadge } from "./verified-badge";

type SessionState = {
  active: boolean;
  availableToClaim: boolean;
  status: "ACTIVE" | "READY_TO_CLAIM" | "INACTIVE";
  balance: string;
  verifiedBalance: string;
  totalRewards: string;
  sessionStartedAt: string | null;
  endsAt: string | null;
  ratePerHour: string;
  adBoostTokens: string;
  epoch: number;
  epochMultiplier: number;
  adsWatchedInSession: number;
  activeMiners: number;
  sessionClaims: number;
  taskCompletions: number;
  adViews: number;
  elapsedHours: number;
  restartEligible: boolean;
};

type Props = {
  username: string;
  displayName: string;
  email: string;
  countryCode: string | null;
  kycStatus: string;
  sessionDurationHours: number | undefined;
};

async function readJson(response: Response) {
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error?.message ?? "The request failed.");
  return body;
}

export function AccountMiningDashboard(props: Props) {
  const [session, setSession] = useState<SessionState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [timeLeft, setTimeLeft] = useState("");
  const [liveNow, setLiveNow] = useState(Date.now());
  const [referralCount, setReferralCount] = useState(0);
  const [referrals, setReferrals] = useState<Array<{ id: string; displayName: string; profilePhotoUrl?: string }>>([]);
  const [globalRank, setGlobalRank] = useState<number | null>(null);
  const claimRefreshRequested = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => setLiveNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    claimRefreshRequested.current = false;
    function updateCountdown() {
      if (!session?.endsAt) {
        setTimeLeft("");
        return;
      }
      const remaining = Math.max(0, new Date(session.endsAt).getTime() - Date.now());
      if (remaining === 0) {
        setTimeLeft("Ready");
        if (session.active && !claimRefreshRequested.current) {
          claimRefreshRequested.current = true;
          void loadSession();
        }
        return;
      }
      const totalSeconds = Math.floor(remaining / 1000);
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;
      setTimeLeft(`${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`);
    }
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(timer);
  }, [session?.endsAt]);

  async function loadOverview() {
    try {
      const [referralsResponse, leaderboardResponse, sessionResponse] = await Promise.all([
        fetch("/api/referrals", { cache: "no-store" }),
        fetch("/api/leaderboards", { cache: "no-store" }),
        fetch("/api/mining/session", { cache: "no-store" })
      ]);
      const referrals = await referralsResponse.json();
      const leaderboard = await leaderboardResponse.json();
      const mining = await sessionResponse.json();
      setReferralCount(Array.isArray(referrals.referrals) ? referrals.referrals.length : 0);
      setReferrals(Array.isArray(referrals.referrals)
        ? referrals.referrals.map((entry: { id: string; displayName: string }) => ({
            id: entry.id,
            displayName: entry.displayName
          }))
        : []);
      const profileResponse = await fetch("/api/auth/me", { cache: "no-store" });
      const profile = await profileResponse.json();
      if (Array.isArray(leaderboard.individuals) && profile?.user?.id) {
        const rank = leaderboard.individuals.find((entry: { id: string }) => entry.id === profile.user.id)?.rank;
        setGlobalRank(typeof rank === "number" ? rank : null);
      }
      setSession(mining);
      setError("");
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Could not load account overview.";
      setError(message);
      dispatchToast("error", message);
    } finally {
      setLoading(false);
    }
  }

  async function loadSession() {
    try {
      setSession(await readJson(await fetch("/api/mining/session", { cache: "no-store" })));
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Could not load mining session.";
      setError(message);
      dispatchToast("error", message);
    }
  }

  useEffect(() => {
    void loadOverview();
  }, []);

  async function startSession() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await readJson(await fetch("/api/mining/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idempotencyKey: crypto.randomUUID() })
      }));
      setNotice("Mining session started.");
      dispatchToast("success", "Mining session started.");
      await loadOverview();
    } catch (startError) {
      const message = startError instanceof Error ? startError.message : "Could not start mining.";
      setError(message);
      dispatchToast("error", message);
    } finally {
      setBusy(false);
    }
  }

  async function claimSession() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await readJson(await fetch("/api/mining/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idempotencyKey: crypto.randomUUID(), restart: session?.restartEligible === true })
      }));
      setNotice(`${result.amount} DUYS was added to your balance.`);
      dispatchToast("success", `${result.amount} DUYS was added to your balance.`);
      await loadOverview();
    } catch (claimError) {
      const message = claimError instanceof Error ? claimError.message : "Could not claim reward.";
      setError(message);
      dispatchToast("error", message);
    } finally {
      setBusy(false);
    }
  }

  const balance = session ? Number(session.balance) : 0;
  const liveBalance =
    session?.active && session.sessionStartedAt
      ? balance + Number(session.ratePerHour) * Math.max(0, liveNow - new Date(session.sessionStartedAt).getTime()) / 3600000
      : balance;
  const active = session?.active === true;
  const ready = session?.availableToClaim === true;

  return (
    <div className="reference-dashboard">
      {error && <p className="auth-error" role="alert">{error}</p>}
      {notice && <p className="kyc-notice" role="status">{notice}</p>}

      <header className="reference-profile">
        <div>
          <span>Good morning</span>
          <strong className="verified-name">
            {props.username || props.displayName || "DUYS member"}
            {props.kycStatus === "APPROVED" && <VerifiedBadge size={15} />}
          </strong>
        </div>
        <Link className="reference-stats-button" href="/stats" aria-label="Open stats">
          {[0, 1, 2, 3].map((dot) => <i key={dot} />)}
        </Link>
      </header>

      <section className="reference-balance">
        <span>Current balance</span>
        <strong>{loading ? "Loading..." : `${liveBalance.toFixed(8)} DUYS`}</strong>
        <div className="reference-balance-footer">
          <p><small>Earning rate</small><b>+{session?.ratePerHour ?? "0"} DUYS/h</b></p>
        </div>
      </section>

      <section className="reference-network">
        <span className="reference-network-mark">D</span>
        <div><strong>DUYS Network</strong><small>Community reward platform</small></div>
      </section>

      <section className="reference-overview">
        <h2>Overview</h2>
        <div className="reference-overview-grid" role="region" aria-label="Scrollable overview cards">
          <article>
            <div className="reference-card-heading"><span>Ambassador</span><b>Level {props.kycStatus === "APPROVED" ? "17" : "1"}</b></div>
            <div className="reference-card-stats"><p><small>Referrals</small><strong>{referralCount}</strong></p><p><small>Global rank</small><strong>{globalRank ? `#${globalRank}` : "-"}</strong></p></div>
            <p className="reference-card-note">Grow your community with referrals.</p>
          </article>
          <article>
            <div className="reference-card-heading"><span>Refer</span></div>
            <p><small>Team users</small><strong>{referralCount}</strong></p>
            <small>View team activity</small>
          </article>
          <article>
            <div className="reference-card-heading"><span>Mining</span><b>{session?.active ? "Live" : "Ready"}</b></div>
            <p><small>Sessions claimed</small><strong>{session?.sessionClaims ?? 0}</strong></p>
            <small>Server-tracked activity</small>
          </article>
        </div>
      </section>

      <Link className="reference-invite" href="/referrals">
        <span className="reference-invite-icon">R</span>
        <div><strong>Invite Friends</strong><small>Earn referral rewards for every member you invite.</small></div>
      </Link>

      <section className="reference-team">
        <div className="reference-section-heading"><h2>Team</h2><Link href="/referrals">View team</Link></div>
        <div className="reference-team-strip">
          {referrals.length ? referrals.map((member) => (
            <Link key={member.id} href="/referrals" className="reference-team-member" title={member.displayName}>
              <img src={member.profilePhotoUrl ?? "/avatar-placeholder.svg"} alt="" />
              <small>{member.displayName}</small>
            </Link>
          )) : (
            <Link href="/referrals" className="reference-team-member">
              <img src="/avatar-placeholder.svg" alt="" />
              <small>Invite</small>
            </Link>
          )}
          <Link href="/referrals" className="reference-team-more">More</Link>
        </div>
      </section>

      <div id="mine" className="reference-mine-panel">
        <Panel title="Mining session" description={timeLeft ? `Time remaining: ${timeLeft}` : "Server-tracked reward session"}>
          <div className="reference-session-actions">
            <div><span>Current status</span><strong>{active ? "Mining" : ready ? "Ready to claim" : "Inactive"}</strong></div>
            {active && session?.restartEligible ? (
              <button className="button button-primary" type="button" disabled={busy} onClick={() => void claimSession()}>{busy ? "Restarting..." : "Restart 24-hour session"}</button>
            ) : active ? (
              <button className="button button-secondary" type="button" disabled>Mining in progress</button>
            ) : ready ? (
              <button className="button button-primary" type="button" disabled={busy} onClick={() => void claimSession()}>{busy ? "Claiming..." : "Claim reward"}</button>
            ) : session?.restartEligible ? (
              <button className="button button-primary" type="button" disabled={busy} onClick={() => void claimSession()}>{busy ? "Restarting..." : "Restart 24-hour session"}</button>
            ) : (
              <button className="button button-primary" type="button" disabled={busy} onClick={() => void startSession()}>{busy ? "Starting..." : "Start mining"}</button>
            )}
          </div>
        </Panel>
      </div>

      <div id="mining-tasks">
        <Panel title="Community tasks" description="Complete administrator-published tasks for DUYS rewards.">
          <MiningTaskBoard />
        </Panel>
      </div>
      <RewardsDisclosure />
    </div>
  );
}
