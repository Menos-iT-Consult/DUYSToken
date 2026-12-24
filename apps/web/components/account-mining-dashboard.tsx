"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { EmptyState, Panel, RewardsDisclosure } from "./page-ui";
import { MiningTaskBoard } from "./mining-task-board";
import { dispatchToast } from "./toast";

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
  const claimRefreshRequested = useRef(false);
  const [liveNow, setLiveNow] = useState(Date.now());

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
        setTimeLeft("Ready to claim");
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
      setTimeLeft(`${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`);
    }
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(timer);
  }, [session?.endsAt]);

  async function loadSession() {
    setLoading(true);
    setError("");
    try {
      const body = await readJson(await fetch("/api/mining/session", { cache: "no-store" }));
      setSession(body);
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Could not load your mining session.";
      setError(message);
      dispatchToast("error", message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadSession();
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
      await loadSession();
    } catch (startError) {
      const message = startError instanceof Error ? startError.message : "Could not start a mining session.";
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
        body: JSON.stringify({ idempotencyKey: crypto.randomUUID() })
      }));
      setNotice(`${result.amount} DUYS was added to your unverified balance.`);
      dispatchToast("success", `${result.amount} DUYS was added to your balance.`);
      await loadSession();
    } catch (claimError) {
      const message = claimError instanceof Error ? claimError.message : "Could not claim this mining session.";
      setError(message);
      dispatchToast("error", message);
    } finally {
      setBusy(false);
    }
  }

  const balance = session?.balance ?? "0";
  const verifiedBalance = session?.verifiedBalance ?? "0";
  const totalRewards = session?.totalRewards ?? "0";
  const liveBalance =
    session?.active && session.sessionStartedAt
      ? Number(balance) +
        Number(session.ratePerHour) *
        Math.max(0, liveNow - new Date(session.sessionStartedAt).getTime()) /
        (60 * 60 * 1000)
      : Number(balance);

  return (
    <div className="page-stack">
      {error && <p className="auth-error" role="alert">{error}</p>}
      {notice && <p className="kyc-notice" role="status">{notice}</p>}
      <div className="account-mobile-header">
        <div>
          <span>Good morning</span>
          <strong>{props.username || props.displayName || "DUYS member"}</strong>
        </div>
        <Link className="stats-dots" href="/stats" aria-label="Open stats">••••</Link>
      </div>
      <div className="live-mining-hero">
        <span>Current balance</span>
        <strong>{loading ? "…" : `${liveBalance.toFixed(8)} DUYS`}</strong>
        <div>
          <p><small>Earning rate</small><b>+{session?.ratePerHour ?? "0"} DUYS/h</b></p>
          {session?.active ? (
            <button className="button button-primary" type="button" disabled>Mining</button>
          ) : session?.availableToClaim ? (
            <button className="button button-primary" type="button" disabled={busy} onClick={() => void claimSession()}>{busy ? "Claiming…" : "Claim"}</button>
          ) : (
            <button className="button button-primary" type="button" disabled={busy} onClick={() => void startSession()}>{busy ? "Starting…" : "Mine"}</button>
          )}
        </div>
      </div>

      <div className="metric-grid">
        <div className="metric-card live-balance-card"><span>Live mining balance</span><strong>{loading ? "…" : `${liveBalance.toFixed(8)} DUYS`}</strong><small>{session?.active ? `Live at ${session.ratePerHour} DUYS/hr` : "Starts when a mining session is active"}</small></div>
        <div className="metric-card"><span>Verified balance</span><strong>{loading ? "…" : verifiedBalance} DUYS</strong><small>Available for configured claim eligibility</small></div>
        <div className="metric-card metric-card-accent"><span>Mining rate</span><strong>{loading ? "…" : session?.ratePerHour} DUYS/hr</strong><small>{session ? `Epoch ${session.epoch} · ${session.epochMultiplier.toFixed(4)}x multiplier` : "Loading effective rate"}</small></div>
        <div className="metric-card"><span>Time left</span><strong>{loading ? "…" : timeLeft || "No active session"}</strong><small>{session?.active ? "Live server-session countdown" : session?.availableToClaim ? "Session reward ready" : `Configured for ${props.sessionDurationHours ?? 24} hours`}</small></div>
        <div className="metric-card"><span>Mining sessions claimed</span><strong>{loading ? "…" : session?.sessionClaims}</strong><small>{session?.activeMiners ?? 0} miners active globally</small></div>
        <div className="metric-card"><span>Task completion</span><strong>{loading ? "…" : session?.taskCompletions}</strong><small>{session?.adViews ?? 0} ad boosts · {session?.adsWatchedInSession ?? 0} this session</small></div>
      </div>

      <div id="mine">
      <Panel title="Mining session" description={`Account: ${props.displayName || props.email}${props.countryCode ? ` · ${props.countryCode}` : ""}`}>
        {loading ? (
          <p className="task-board-status">Loading session…</p>
        ) : (
          <div className="account-session-actions">
            <div>
              <span className="eyebrow">Server-tracked reward session</span>
              <h3>{session?.active ? "Session is active" : session?.availableToClaim ? "Session is ready to claim" : "Start a new session"}</h3>
              {session?.endsAt && (
                <p>
                  {session.active ? <><strong className="session-time">{timeLeft}</strong> remaining · </> : null}
                  Ends <strong>{new Date(session.endsAt).toLocaleString()}</strong>
                </p>
              )}
            </div>
            {session?.active ? (
              <button className="button button-secondary" type="button" disabled>Mining in progress</button>
            ) : session?.availableToClaim ? (
              <button className="button button-primary" type="button" disabled={busy} onClick={() => void claimSession()}>{busy ? "Claiming…" : "Claim session reward"}</button>
            ) : (
              <button className="button button-primary" type="button" disabled={busy} onClick={() => void startSession()}>{busy ? "Starting…" : "Start mining session"}</button>
            )}
          </div>
        )}
        <p className="panel-footnote">The session is recorded server-side. Claim only becomes available after the configured session duration has ended.</p>
      </Panel>
      </div>

      <div className="content-grid content-grid-wide">
        <Panel title="Account setup" description="Your account verification and claim readiness.">
          <div className="detail-list">
            <div className="detail-row"><span>Country</span><strong>{props.countryCode ?? "Not set"}</strong></div>
            <div className="detail-row"><span>KYC status</span><strong>{props.kycStatus.replaceAll("_", " ")}</strong></div>
            <div className="detail-row"><span>Total recorded rewards</span><strong>{totalRewards} DUYS</strong></div>
            <div className="detail-row"><span>Per-session ad boost</span><strong>{session ? `${session.adBoostTokens} DUYS` : "Loading…"}</strong></div>
          </div>
        </Panel>
        <Panel title="Next steps" description="Complete the actions required by the platform.">
          <div className="next-step-list">
            <a href="/kyc"><span className="step-icon">K</span><span><strong>Complete KYC</strong><small>Required for verified balances in configured claims</small></span><b></b></a>
            <a href="/referrals"><span className="step-icon">R</span><span><strong>Share your referral</strong><small>Bring others into your community</small></span><b></b></a>
            <a href="/claim"><span className="step-icon">C</span><span><strong>Check claims</strong><small>View current wallet and claim requirements</small></span><b></b></a>
          </div>
        </Panel>
      </div>

      <div id="mining-tasks">
        <Panel title="Community mining tasks" description="Complete administrator-published tasks for additional DUYS rewards.">
          <MiningTaskBoard />
        </Panel>
      </div>

      {Number(totalRewards) === 0 && (
        <Panel title="Recent account activity" description="Your reward and task history will appear as you participate.">
          <EmptyState icon="A" title="No activity yet" description="Start a mining session or complete an open community task." />
        </Panel>
      )}
      <RewardsDisclosure />
    </div>
  );
}
