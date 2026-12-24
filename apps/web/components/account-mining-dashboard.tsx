"use client";

import { useEffect, useState } from "react";
import { EmptyState, Panel, RewardsDisclosure } from "./page-ui";
import { MiningTaskBoard } from "./mining-task-board";

type SessionState = {
  active: boolean;
  availableToClaim: boolean;
  status: "ACTIVE" | "READY_TO_CLAIM" | "INACTIVE";
  balance: string;
  verifiedBalance: string;
  totalRewards: string;
  sessionStartedAt: string | null;
  endsAt: string | null;
};

type Props = {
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

  async function loadSession() {
    setLoading(true);
    setError("");
    try {
      const body = await readJson(await fetch("/api/mining/session", { cache: "no-store" }));
      setSession(body);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load your mining session.");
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
      await loadSession();
    } catch (startError) {
      setError(startError instanceof Error ? startError.message : "Could not start a mining session.");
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
      await loadSession();
    } catch (claimError) {
      setError(claimError instanceof Error ? claimError.message : "Could not claim this mining session.");
    } finally {
      setBusy(false);
    }
  }

  const balance = session?.balance ?? "0";
  const verifiedBalance = session?.verifiedBalance ?? "0";
  const totalRewards = session?.totalRewards ?? "0";

  return (
    <div className="page-stack">
      {error && <p className="auth-error" role="alert">{error}</p>}
      {notice && <p className="kyc-notice" role="status">{notice}</p>}

      <div className="metric-grid">
        <div className="metric-card"><span>Unverified balance</span><strong>{loading ? "…" : balance} DUYS</strong><small>Moves to verified balance after approved KYC</small></div>
        <div className="metric-card"><span>Verified balance</span><strong>{loading ? "…" : verifiedBalance} DUYS</strong><small>Available for configured claim eligibility</small></div>
        <div className="metric-card"><span>Session status</span><strong>{loading ? "Loading…" : session?.status === "ACTIVE" ? "Mining" : session?.status === "READY_TO_CLAIM" ? "Ready to claim" : "Ready to start"}</strong><small>{props.sessionDurationHours ? `${props.sessionDurationHours} hour configured session` : "Configured session"}</small></div>
      </div>

      <Panel title="Mining session" description={`Account: ${props.displayName || props.email}${props.countryCode ? ` · ${props.countryCode}` : ""}`}>
        {loading ? (
          <p className="task-board-status">Loading session…</p>
        ) : (
          <div className="account-session-actions">
            <div>
              <span className="eyebrow">Server-tracked reward session</span>
              <h3>{session?.active ? "Session is active" : session?.availableToClaim ? "Session is ready to claim" : "Start a new session"}</h3>
              {session?.endsAt && <p>Ends <strong>{new Date(session.endsAt).toLocaleString()}</strong></p>}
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

      <div className="content-grid content-grid-wide">
        <Panel title="Account setup" description="Your account verification and claim readiness.">
          <div className="detail-list">
            <div className="detail-row"><span>Country</span><strong>{props.countryCode ?? "Not set"}</strong></div>
            <div className="detail-row"><span>KYC status</span><strong>{props.kycStatus.replaceAll("_", " ")}</strong></div>
            <div className="detail-row"><span>Total recorded rewards</span><strong>{totalRewards} DUYS</strong></div>
          </div>
        </Panel>
        <Panel title="Next steps" description="Complete the actions required by the platform.">
          <div className="next-step-list">
            <a href="/kyc"><span className="step-icon">◎</span><span><strong>Complete KYC</strong><small>Required for verified balances in configured claims</small></span><b>↗</b></a>
            <a href="/referrals"><span className="step-icon">＋</span><span><strong>Share your referral</strong><small>Bring others into your community</small></span><b>↗</b></a>
            <a href="/claim"><span className="step-icon">↗</span><span><strong>Check claims</strong><small>View current wallet and claim requirements</small></span><b>↗</b></a>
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
          <EmptyState icon="◷" title="No activity yet" description="Start a mining session or complete an open community task." />
        </Panel>
      )}
      <RewardsDisclosure />
    </div>
  );
}
