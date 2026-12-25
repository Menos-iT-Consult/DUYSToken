"use client";

import { useEffect, useState } from "react";
import { SiteIcon } from "./page-ui";

type KycEntry = {
  id: string;
  status: string;
  screeningStatus: string;
  screeningFindings: unknown;
  consentAt: string | null;
  submittedAt: string;
  user: { id: string; email: string; displayName: string | null; countryCode: string | null };
  evidence: Array<{ id: string; type: string; contentType: string; sizeBytes: number; uploadedAt: string | null }>;
};

async function jsonResponse(response: Response) {
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error?.message ?? "The request failed.");
  return body;
}

function badge(status: string, findings: unknown) {
  if (status === "CLEAR") return ["green", "Screening clear — reviewer decision required"];
  const signals = findings && typeof findings === "object"
    ? (findings as Record<string, unknown>).signals
    : undefined;
  if (Array.isArray(signals) && signals.some((signal) =>
    signal !== null && typeof signal === "object" &&
    "code" in signal && signal.code === "possible_duplicate_face_match"
  )) {
    return ["red", "Possible duplicate match — manual review required"];
  }
  if (status === "REVIEW_REQUIRED" || status === "FAILED") return ["amber", "Manual review required"];
  if (status === "MANUAL_REVIEW") return ["amber", "Biometric screening declined — manual review"];
  return ["amber", "Screening pending"];
}

export function KycReviewQueue() {
  const [entries, setEntries] = useState<KycEntry[]>([]);
  const [filter, setFilter] = useState("PENDING");
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadQueue() {
    setLoading(true);
    setError("");
    try {
      const body = await jsonResponse(await fetch(`/api/admin/kyc?status=${filter}`, { cache: "no-store" }));
      setEntries(body.submissions);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load review queue.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadQueue();
  }, [filter]);

  async function openEvidence(evidenceId: string) {
    setBusy(evidenceId);
    setError("");
    try {
      const body = await jsonResponse(await fetch(`/api/admin/kyc/evidence/${evidenceId}`));
      window.open(body.url, "_blank", "noopener,noreferrer");
    } catch (openError) {
      setError(openError instanceof Error ? openError.message : "Evidence is unavailable.");
    } finally {
      setBusy("");
    }
  }

  async function decide(entry: KycEntry, decision: "APPROVED" | "REJECTED") {
    const reason = reasons[entry.id]?.trim() ?? "";
    if (reason.length < 10) {
      setError("Enter a review reason of at least 10 characters before deciding.");
      return;
    }
    if (!window.confirm(`Confirm ${decision.toLowerCase()} for ${entry.user.email}?`)) return;

    setBusy(entry.id);
    setError("");
    setNotice("");
    try {
      await jsonResponse(await fetch("/api/admin/kyc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId: entry.id, decision, reason })
      }));
      setNotice(`Application ${decision.toLowerCase()}.`);
      await loadQueue();
    } catch (decisionError) {
      setError(decisionError instanceof Error ? decisionError.message : "Could not save this decision.");
    } finally {
      setBusy("");
    }
  }

  return (
    <section className="kyc-review-workspace">
      <div className="kyc-review-toolbar">
        <label>
          Queue status
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="PENDING">Awaiting decision</option>
            <option value="APPROVED">Approved history</option>
            <option value="REJECTED">Rejected history</option>
          </select>
        </label>
        <button className="button button-small button-secondary" type="button" onClick={() => void loadQueue()} disabled={loading}>Refresh queue</button>
      </div>
      {error && <p className="auth-error" role="alert">{error}</p>}
      {notice && <p className="kyc-notice" role="status">{notice}</p>}
      {loading ? <section className="panel">Loading review queue…</section> : entries.length === 0 ? (
        <section className="panel"><div className="empty-state"><span className="empty-icon"><SiteIcon name="shield" /></span><h3>No applications in this queue</h3><p>New submissions will appear after the applicant completes evidence upload.</p></div></section>
      ) : entries.map((entry) => {
        const [color, label] = badge(entry.screeningStatus, entry.screeningFindings);
        const findings = entry.screeningFindings && typeof entry.screeningFindings === "object"
          ? Object.entries(entry.screeningFindings as Record<string, unknown>)
          : [];
        return (
          <article className="kyc-review-card panel" key={entry.id}>
            <header className="kyc-review-heading">
              <div>
                <span className={`kyc-badge kyc-badge-${color}`}>{label}</span>
                <h2>{entry.user.displayName || "Unnamed applicant"}</h2>
                <p>{entry.user.email} · {entry.user.countryCode ?? "Country unavailable"}</p>
              </div>
              <span className="kyc-review-date">{new Date(entry.submittedAt).toLocaleString()}</span>
            </header>
            <div className="kyc-review-evidence">
              {entry.evidence.map((item) => (
                <button className="button button-small button-secondary" key={item.id} type="button" disabled={busy === item.id} onClick={() => void openEvidence(item.id)}>
                  {busy === item.id ? "Opening…" : `View ${item.type.replaceAll("_", " ").toLowerCase()}`}
                </button>
              ))}
            </div>
            {findings.length > 0 && (
              <div className="kyc-screening-findings">
                <strong>Automated screening signals</strong>
                <dl>
                  {findings.map(([key, value]) => (
                    <div key={key}><dt>{key.replaceAll("_", " ")}</dt><dd>{typeof value === "string" || typeof value === "number" ? String(value) : JSON.stringify(value)}</dd></div>
                  ))}
                </dl>
              </div>
            )}
            {entry.status === "PENDING" && (
              <div className="kyc-review-decision">
                <label>
                  Reviewer reason
                  <textarea rows={3} minLength={10} maxLength={2000} value={reasons[entry.id] ?? ""} onChange={(event) => setReasons((previous) => ({ ...previous, [entry.id]: event.target.value }))} placeholder="Summarize your review without copying sensitive document data." />
                </label>
                <div className="kyc-review-actions">
                  <button className="button button-primary" type="button" disabled={busy === entry.id} onClick={() => void decide(entry, "APPROVED")}>Approve</button>
                  <button className="button button-secondary" type="button" disabled={busy === entry.id} onClick={() => void decide(entry, "REJECTED")}>Reject</button>
                </div>
              </div>
            )}
          </article>
        );
      })}
      <p className="panel-footnote">Green screening is not approval. Reviewers make every final decision; possible duplicate-face matches are signals, not proof.</p>
    </section>
  );
}
