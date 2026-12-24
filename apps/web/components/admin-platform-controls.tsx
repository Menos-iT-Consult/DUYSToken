"use client";

import { useEffect, useState } from "react";
import { dispatchToast } from "./toast";

type Gate = "tge_claim_enabled" | "kyc_enabled" | "wallet_submission_enabled";
type GateState = Partial<Record<Gate, boolean>>;

async function jsonResponse(response: Response) {
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error?.message ?? "The request failed.");
  return body;
}

export function AdminPlatformControls() {
  const [gates, setGates] = useState<GateState>({});
  const [busy, setBusy] = useState<Gate | "load" | null>("load");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setBusy("load");
    setError("");
    try {
      const body = await jsonResponse(await fetch("/api/admin/config", { cache: "no-store" }));
      const values: GateState = {};
      for (const key of ["tge_claim_enabled", "kyc_enabled", "wallet_submission_enabled"] as const) {
        const row = body.configs.find((item: { key: string }) => item.key === key);
        if (!row || typeof row.valueJson !== "boolean") {
          throw new Error(`The ${key === "kyc_enabled" ? "KYC" : key === "wallet_submission_enabled" ? "wallet submission" : "claims"} switch is not configured.`);
        }
        values[key] = row.valueJson;
      }
      setGates(values);
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Could not load platform controls.";
      setError(message);
      dispatchToast("error", message);
    } finally {
      setBusy(null);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function setGate(key: Gate, enabled: boolean) {
    const label = key === "kyc_enabled" ? "KYC" : key === "wallet_submission_enabled" ? "wallet submission" : "claims";
    if (!enabled && !window.confirm(`Close ${label} for new user submissions?`)) return;
    setBusy(key);
    setError("");
    setNotice("");
    try {
      await jsonResponse(await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value: enabled })
      }));
      setGates((previous) => ({ ...previous, [key]: enabled }));
      const message = `${label} are now ${enabled ? "open" : "closed"}.`;
      setNotice(message);
      dispatchToast("success", message);
    } catch (updateError) {
      const message = updateError instanceof Error ? updateError.message : `Could not update ${label}.`;
      setError(message);
      dispatchToast("error", message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="platform-gates">
      {error && <p className="auth-error" role="alert">{error}</p>}
      {notice && <p className="kyc-notice" role="status">{notice}</p>}
      {([
        ["tge_claim_enabled", "On-chain claims", "Controls whether users can prepare new claim signatures. Existing signatures remain valid until their configured expiry."],
        ["kyc_enabled", "KYC applications", "Controls new KYC drafts, upload URLs, and submissions. Already-submitted applications remain available to reviewers."],
        ["wallet_submission_enabled", "Wallet submission", "Locked until opened by an administrator. When closed, users cannot submit or verify a wallet."]
      ] as const).map(([key, title, description]) => (
        <article className="platform-gate-card" key={key}>
          <div>
            <span className="eyebrow">{title}</span>
            <p>{description}</p>
            <strong>{gates[key] === undefined ? "Status unavailable" : gates[key] ? "Open" : "Closed"}</strong>
          </div>
          <button
            className={`button ${gates[key] ? "button-secondary" : "button-primary"}`}
            type="button"
            disabled={busy !== null || gates[key] === undefined}
            onClick={() => void setGate(key, !gates[key])}
          >
            {busy === key ? "Saving…" : gates[key] ? `Close ${title}` : `Open ${title}`}
          </button>
        </article>
      ))}
      <button className="button button-small button-secondary" type="button" onClick={() => void load()} disabled={busy !== null}>
        Refresh controls
      </button>
    </div>
  );
}
