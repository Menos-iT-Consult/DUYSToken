"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatMiningRate, MINING_RESTART_AFTER_HOURS } from "@duys/shared";
import { Panel, RewardsDisclosure } from "./page-ui";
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
  profilePhotoUrl: string | null;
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
  const [error, setError] = useState("");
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
        ? referrals.referrals.map((entry: { id: string; displayName: string; profilePhotoUrl?: string | null }) => ({
            id: entry.id,
            displayName: entry.displayName,
            profilePhotoUrl: entry.profilePhotoUrl ?? undefined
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

  useEffect(() => {
    const refresh = () => void loadSession();
    window.addEventListener("duys:mining-updated", refresh);
    return () => window.removeEventListener("duys:mining-updated", refresh);
  }, []);

  const balance = session ? Number(session.balance) : 0;
  const liveBalance =
    session?.active && session.sessionStartedAt
      ? balance + Number(session.ratePerHour) * Math.max(0, liveNow - new Date(session.sessionStartedAt).getTime()) / 3600000
      : balance;
  const active = session?.active === true;
  const ready = session?.availableToClaim === true;
  const profileName = props.username
    ? `@${props.username.replace(/^@/, "")}`
    : props.displayName || "DUYS member";
  const balanceText = liveBalance.toLocaleString("en-US", { maximumFractionDigits: 8 });

  return (
    <div className="reference-dashboard">
      {error && <p className="auth-error" role="alert">{error}</p>}

      <header className="reference-profile">
        <div className="reference-profile-main">
          <img src={props.profilePhotoUrl ?? "/avatar-placeholder.svg"} alt="" />
          <div>
            <span>Good morning,</span>
            <strong className="verified-name">
              {profileName}
              {props.kycStatus === "APPROVED" && <VerifiedBadge size={17} />}
            </strong>
          </div>
        </div>
        <Link className="reference-stats-button" href="/stats" aria-label="Open stats">
          {[0, 1, 2, 3].map((dot) => <i key={dot} />)}
        </Link>
      </header>

      <section className="reference-balance">
        <span className="reference-balance-label">Current balance</span>
        <Link className="reference-balance-info" href="/stats" aria-label="Learn about server-tracked rewards" title="Rewards are tracked by the DUYS server.">
          i
        </Link>
        <div className="reference-balance-amount">
          <span className="reference-balance-up" aria-hidden="true">↑</span>
          <strong>{loading ? "Loading..." : balanceText}</strong>
          <span className="reference-balance-unit">DUYS</span>
        </div>
        <div className="reference-balance-footer">
          <p>
            <small>Earning rate</small>
            <b>+{formatMiningRate(session?.ratePerHour ?? "0")} <span>DUYS/h</span></b>
          </p>
          <p>
            <small>Time left</small>
            <b aria-label={`Time left: ${timeLeft || (ready ? "Ready to claim" : "No active session")}`}>
              {timeLeft || (ready ? "Ready to claim" : "Inactive")}
            </b>
          </p>
        </div>
        <div className="reference-balance-pagination" aria-hidden="true">
          <i /><i /><i />
        </div>
      </section>

      <section className="reference-network">
        <span className="reference-network-mark" aria-hidden="true">
          <svg viewBox="0 0 48 48" focusable="false">
            <path d="m24 1 3.5 15 10-11-6 14 15-4-14 8 14 7-15-3 3 15-8-14-8 14 3-15-15 3 14-7-14-8 15 4-6-14 10 11z" />
          </svg>
        </span>
        <div><strong>DUYS Network</strong><small>Community rewards · tracked server-side</small></div>
      </section>

      <section className="reference-overview">
        <h2>Overview</h2>
        <div className="reference-overview-grid" role="region" aria-label="Scrollable overview cards">
          <article>
            <div className="reference-card-heading"><span>Ambassador</span><b>{props.kycStatus === "APPROVED" ? "Verified" : "Member"}</b></div>
            <div className="reference-card-stats"><p><small>Referrals</small><strong>{referralCount}</strong></p><p><small>Global rank</small><strong>{globalRank ? `#${globalRank}` : "-"}</strong></p></div>
            <p className="reference-card-note">Build your DUYS community together.</p>
          </article>
          <article>
            <div className="reference-card-heading"><span>Referrals</span></div>
            <p><small>Team users</small><strong>{referralCount.toLocaleString()}</strong></p>
            <small>View your team activity</small>
          </article>
          <article>
            <div className="reference-card-heading"><span>Mining</span><b>{active ? "Live" : ready ? "Ready" : "Inactive"}</b></div>
            <p><small>Sessions claimed</small><strong>{(session?.sessionClaims ?? 0).toLocaleString()}</strong></p>
            <small>Server-tracked activity</small>
          </article>
        </div>
      </section>

      <Link className="reference-invite" href="/referrals">
        <span className="reference-invite-icon" aria-hidden="true">
          <svg viewBox="0 0 32 32" focusable="false">
            <circle cx="12" cy="10" r="4" />
            <path d="M4 25c0-5 3-8 8-8s8 3 8 8M24 11v10m-5-5h10" />
          </svg>
        </span>
        <div><strong>Invite Friends</strong><small>Grow your team and earn eligible referral rewards.</small></div>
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
            <div>
              <span>Current status</span>
              <strong>{active ? "Mining" : ready ? "Ready to claim" : "Inactive"}</strong>
            </div>
            <p className="reference-mining-hint">
              {active && session?.restartEligible
                ? "Tap Mine in the bottom navigation to restart your session."
                : active
                  ? `Mining can be restarted after ${MINING_RESTART_AFTER_HOURS} hours from the bottom navigation.`
                  : ready
                    ? "Tap Mine in the bottom navigation to collect your reward."
                    : "Tap Mine in the bottom navigation to start mining."}
            </p>
          </div>
        </Panel>
      </div>

      <RewardsDisclosure />
    </div>
  );
}
