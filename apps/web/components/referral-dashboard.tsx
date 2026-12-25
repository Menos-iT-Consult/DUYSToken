"use client";

import { useEffect, useState } from "react";
import { Panel, SiteIcon } from "./page-ui";
import { dispatchToast } from "./toast";
import { VerifiedBadge } from "./verified-badge";

type Referral = {
  id: string;
  displayName: string;
  kycStatus?: "APPROVED" | "NOT_STARTED" | "PENDING" | "REJECTED";
  totalMined?: string;
  joinedAt: string;
};

async function readJson(response: Response) {
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error?.message ?? "Could not load referrals.");
  return body;
}

export function ReferralDashboard({
  inviteBaseUrl
}: {
  inviteBaseUrl: string;
}) {
  const [code, setCode] = useState("");
  const [visibility, setVisibility] = useState("SHOW_MINED");
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const body = await readJson(await fetch("/api/referrals", { cache: "no-store" }));
      setCode(body.referralCode);
      setVisibility(body.visibility);
      setReferrals(body.referrals);
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Could not load referrals.";
      setError(message);
      dispatchToast("error", message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function copyInvite() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await navigator.clipboard.writeText(`${inviteBaseUrl}/r/${encodeURIComponent(code)}`);
      setNotice("Referral link copied.");
      dispatchToast("success", "Referral link copied.");
    } catch {
      setError("Could not copy the referral link. Select and copy it manually.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleVisibility() {
    const nextVisibility = visibility === "ANONYMOUS" ? "SHOW_MINED" : "ANONYMOUS";
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await readJson(await fetch("/api/referrals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visibility: nextVisibility })
      }));
      setVisibility(nextVisibility);
      setNotice(nextVisibility === "ANONYMOUS" ? "Your referrals are now anonymous." : "Referral names are now visible.");
      dispatchToast("success", nextVisibility === "ANONYMOUS" ? "Referral visibility changed to anonymous." : "Referral names are visible.");
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not update referral visibility.");
    } finally {
      setBusy(false);
    }
  }

  const inviteLink = code ? `${inviteBaseUrl}/r/${encodeURIComponent(code)}` : "";

  return (
    <div className="content-grid referral-dashboard">
      <Panel title="Your referral link" description="Share this link so the referral code is prefilled at signup.">
        {loading ? (
          <p className="task-board-status">Loading your referral link…</p>
        ) : (
          <>
            {error && <p className="auth-error" role="alert">{error}</p>}
            {notice && <p className="kyc-notice" role="status">{notice}</p>}
            <div className="referral-link-box">
              <div><span>Referral code</span><strong>{code || "Unavailable"}</strong></div>
              <input readOnly value={inviteLink} aria-label="Referral link" onFocus={(event) => event.currentTarget.select()} />
              <button className="button button-primary" type="button" disabled={!code || busy} onClick={() => void copyInvite()}>
                {busy ? "Please wait…" : "Copy referral link"}
              </button>
            </div>
          </>
        )}
      </Panel>

      <Panel title="Referral activity" description={`${referrals.length} member${referrals.length === 1 ? "" : "s"} joined through you`}>
        {loading ? (
          <p className="task-board-status">Loading referral activity…</p>
        ) : referrals.length === 0 ? (
          <div className="empty-state"><span className="empty-icon"><SiteIcon name="referrals" /></span><h3>No referrals yet</h3><p>Share your invite link to build your referral community.</p></div>
        ) : (
          <div className="detail-list">
            {referrals.map((referral) => (
              <div className="detail-row" key={referral.id}>
                <div>
                  <strong className="verified-name">
                    {referral.displayName}
                    {referral.kycStatus === "APPROVED" && <VerifiedBadge size={14} />}
                  </strong>
                  <small>Joined {new Date(referral.joinedAt).toLocaleDateString()}</small>
                </div>
                <strong>{referral.totalMined ? `${referral.totalMined} DUYS tracked` : "Tracked privately"}</strong>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="Referral privacy" description="Control whether referred members show as named or anonymous.">
        <div className="referral-privacy-row">
          <div><span>Current mode</span><strong>{visibility === "ANONYMOUS" ? "Anonymous" : "Show tracked names"}</strong></div>
          <button className="button button-secondary" type="button" disabled={loading || busy} onClick={() => void toggleVisibility()}>
            {visibility === "ANONYMOUS" ? "Show names" : "Use anonymous"}
          </button>
        </div>
      </Panel>
    </div>
  );
}
