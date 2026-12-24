"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { dispatchToast } from "./toast";

type EvidenceType = "ID_FRONT" | "ID_BACK" | "SELFIE";
type EvidenceState = Record<EvidenceType, boolean>;

type Submission = {
  id: string;
  status: string;
  screeningStatus: string;
  consentAt: string | null;
  consentVersion: string | null;
  submittedAt: string;
  evidence: Array<{ type: EvidenceType; uploadStatus: string }>;
};

const emptyEvidence: EvidenceState = {
  ID_FRONT: false,
  ID_BACK: false,
  SELFIE: false
};

function isEvidenceType(value: unknown): value is EvidenceType {
  return value === "ID_FRONT" || value === "ID_BACK" || value === "SELFIE";
}

async function responseJson(response: Response) {
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(body?.error?.message ?? "The request could not be completed.");
  }
  return body;
}

async function sha256(file: File) {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function KycApplication({ enabled, retentionDays }: { enabled: boolean; retentionDays?: number }) {
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [accountStatus, setAccountStatus] = useState("NOT_STARTED");
  const [biometricConsent, setBiometricConsent] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [evidence, setEvidence] = useState<EvidenceState>(emptyEvidence);
  const [loading, setLoading] = useState(true);
  const [busyType, setBusyType] = useState<EvidenceType | "start" | "submit" | null>(null);
  const [livenessNonce, setLivenessNonce] = useState("");
  const [livenessProof, setLivenessProof] = useState("");
  const [livenessLive, setLivenessLive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState("");
  const retentionDescription = retentionDays === undefined
    ? "the configured retention period"
    : `${retentionDays} days`;

  async function loadStatus() {
    setLoading(true);
    try {
      const body = await responseJson(await fetch("/api/kyc", { cache: "no-store" }));
      setAccountStatus(body.status);
      const active = body.submissions.find((item: Submission) => item.status === "NOT_STARTED") ??
        body.submissions[0] ?? null;
      setSubmission(active);
      if (active) {
        setBiometricConsent(Boolean(active.consentAt));
        setPrivacyAccepted(Boolean(active.consentVersion));
        const uploaded: EvidenceState = { ...emptyEvidence };
        for (const item of active.evidence as Array<{ type: unknown; uploadStatus: string }>) {
          const evidenceType = item.type;
          if (item.uploadStatus === "UPLOADED" && isEvidenceType(evidenceType)) uploaded[evidenceType] = true;
        }
        setEvidence(uploaded);
      }
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Could not load KYC status.";
      setError(message);
      dispatchToast("error", message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadStatus();
  }, []);

  async function startApplication() {
    setError("");
    setBusyType("start");
    try {
      const body = await responseJson(await fetch("/api/kyc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acceptPrivacyPolicy: privacyAccepted, biometricConsent })
      }));
      setSubmission({ ...body.submission, evidence: [] });
      setEvidence(emptyEvidence);
    } catch (startError) {
      const message = startError instanceof Error ? startError.message : "Could not start KYC.";
      setError(message);
      dispatchToast("error", message);
    } finally {
      setBusyType(null);
    }
  }

  async function uploadEvidence(type: EvidenceType, event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || !submission) return;
    await uploadBlob(type, file);
  }

  async function uploadBlob(type: EvidenceType, file: File, livenessProofOverride?: string) {
    if (!submission) return;
    setError("");
    setBusyType(type);

    try {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        throw new Error("Choose a JPEG, PNG, or WebP image.");
      }
      const checksumSha256 = await sha256(file);
      const signed = await responseJson(await fetch("/api/kyc/evidence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: submission.id,
          type,
          contentType: file.type,
          sizeBytes: file.size,
          checksumSha256,
          ...(type === "SELFIE"
            ? { livenessNonce, livenessProof: livenessProofOverride ?? livenessProof }
            : {})
        })
      }));
      const uploaded = await fetch(signed.uploadUrl, {
        method: "PUT",
        headers: signed.requiredHeaders,
        body: file
      });
      if (!uploaded.ok) throw new Error("Private image upload failed. Try again.");
      await responseJson(await fetch("/api/kyc/evidence/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ evidenceId: signed.evidenceId })
      }));
      setEvidence((previous) => ({ ...previous, [type]: true }));
      dispatchToast("success", type === "SELFIE" ? "Liveness selfie uploaded." : "Evidence uploaded.");
    } catch (uploadError) {
      const message = uploadError instanceof Error ? uploadError.message : "Could not upload this image.";
      setError(message);
      dispatchToast("error", message);
    } finally {
      setBusyType(null);
    }
  }

  async function startLiveness() {
    if (!submission) return;
    setError("");
    setBusyType("SELFIE");
    try {
      const body = await responseJson(await fetch("/api/kyc/liveness", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId: submission.id })
      }));
      setLivenessNonce(body.nonce);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setLivenessLive(true);
    } catch (livenessError) {
      const message = livenessError instanceof Error ? livenessError.message : "Could not start the selfie liveness check.";
      setError(message);
      dispatchToast("error", message);
    } finally {
      setBusyType(null);
    }
  }

  function stopLiveness() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setLivenessLive(false);
  }

  async function captureLiveness() {
    if (!submission || !videoRef.current || !livenessNonce) return;
    setBusyType("SELFIE");
    setError("");
    try {
      const video = videoRef.current;
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 720;
      canvas.height = video.videoHeight || 720;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Camera capture is unavailable.");
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const proofBytes = crypto.getRandomValues(new Uint8Array(24));
      const proof = Array.from(proofBytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
      const completed = await responseJson(await fetch("/api/kyc/liveness/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId: submission.id, nonce: livenessNonce, proof })
      }));
      setLivenessProof(completed.proof);
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Could not capture selfie.")), "image/jpeg", 0.92);
      });
      stopLiveness();
      await uploadBlob("SELFIE", new File([blob], "liveness-selfie.jpg", { type: "image/jpeg" }), completed.proof);
    } catch (captureError) {
      const message = captureError instanceof Error ? captureError.message : "Could not complete liveness selfie.";
      setError(message);
      dispatchToast("error", message);
    } finally {
      setBusyType(null);
    }
  }

  async function submitApplication() {
    if (!submission) return;
    setError("");
    setBusyType("submit");
    try {
      const body = await responseJson(await fetch("/api/kyc/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId: submission.id })
      }));
      setSubmission({ ...submission, ...body.submission });
      dispatchToast("success", "KYC application submitted.");
      await loadStatus();
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Could not submit your application.";
      setError(message);
      dispatchToast("error", message);
      setBusyType(null);
    }
  }

  if (loading) {
    return <section className="kyc-application panel" aria-live="polite">Loading verification status…</section>;
  }

  if (accountStatus === "APPROVED" || submission?.status === "APPROVED") {
    return (
      <section className="kyc-application panel">
        <span className="kyc-badge kyc-badge-green">Approved</span>
        <h2>Identity verification complete</h2>
        <p>Your KYC decision has been recorded by a human reviewer.</p>
      </section>
    );
  }

  if (!enabled && submission?.status !== "PENDING") {
    return (
      <section className="kyc-application panel">
        <span className="kyc-badge kyc-badge-amber">Applications paused</span>
        <h2>KYC is temporarily closed</h2>
        <p>New applications and evidence submissions are paused by the platform administrator. Any unfinished draft will remain available when KYC reopens.</p>
      </section>
    );
  }

  if (submission?.status === "REJECTED") {
    return (
      <section className="kyc-application panel">
        <span className="kyc-badge kyc-badge-red">Application declined</span>
        <h2>Start a new application</h2>
        <p>Your prior application was not approved. Review the photo guidance and submit new evidence for a fresh human review.</p>
        <button className="button button-primary panel-button" type="button" onClick={() => {
          setSubmission(null);
          setPrivacyAccepted(false);
          setBiometricConsent(false);
          setEvidence(emptyEvidence);
          setError("");
        }}>Start again</button>
      </section>
    );
  }

  if (submission && submission.status !== "NOT_STARTED") {
    const screening = submission.screeningStatus;
    const badge = screening === "CLEAR"
      ? ["green", "Screening clear"]
      : screening === "REVIEW_REQUIRED" || screening === "FAILED"
        ? ["red", "Manual review required"]
        : screening === "MANUAL_REVIEW"
          ? ["amber", "Manual review"]
          : ["amber", "Screening in progress"];
    return (
      <section className="kyc-application panel">
        <span className={`kyc-badge kyc-badge-${badge[0]}`}>{badge[1]}</span>
        <h2>Application under review</h2>
        <p>Your evidence is private. A screening pass is not approval; a reviewer makes every final decision.</p>
        <div className="detail-list">
          <div className="detail-row"><span>Application</span><strong>{submission.status}</strong></div>
          <div className="detail-row"><span>Submitted</span><strong>{new Date(submission.submittedAt).toLocaleDateString()}</strong></div>
        </div>
      </section>
    );
  }

  return (
    <section className="kyc-application panel">
      {!submission ? (
        <>
          <span className="eyebrow">Private identity check</span>
          <h2>Before you begin</h2>
          <p>We use your ID and selfie to verify your account. Documents are stored privately and deleted {retentionDescription} after a final decision.</p>
          <details className="kyc-privacy-details">
            <summary>What information is processed?</summary>
            <p>Your ID and selfie are stored in private object storage. Authorized KYC reviewers and the app's screening process can access them. If you consent to biometric screening, face features may be compared with retained applications to flag possible duplicate accounts. Face matching is a screening signal only, not proof of identity or fraud. We do not send your images to an external KYC provider. Evidence and biometric templates are deleted {retentionDescription} after a final decision. If you decline biometric processing, a reviewer still handles your application manually.</p>
          </details>
          <label className="kyc-check">
            <input type="checkbox" checked={privacyAccepted} onChange={(event) => setPrivacyAccepted(event.target.checked)} />
            <span>I have read and accept the identity-data privacy notice.</span>
          </label>
          <label className="kyc-check">
            <input type="checkbox" checked={biometricConsent} onChange={(event) => setBiometricConsent(event.target.checked)} />
            <span>I consent to automated biometric screening, including face comparison against retained KYC applications. I can decline and request manual review.</span>
          </label>
          <p className="kyc-small">If you decline biometric screening, your application can still be submitted for manual review.</p>
          <button className="button button-primary panel-button" type="button" disabled={!privacyAccepted || busyType === "start"} onClick={() => void startApplication()}>
            {busyType === "start" ? "Starting…" : "Continue to document upload"}
          </button>
        </>
      ) : (
        <>
          <span className="eyebrow">Document capture</span>
          <h2>Submit clear, recent images</h2>
          <p>Use original photos, not screenshots or edited images. Your images are encrypted in private storage and are not publicly accessible.</p>
          <div className="kyc-capture-guidance">
            <strong>For a successful photo</strong>
            <ul>
              <li>Use bright, even lighting; avoid reflections and glare.</li>
              <li>Keep the full ID in frame and all text readable.</li>
              <li>For the selfie, remove hats/caps and spectacles; face the camera clearly.</li>
              <li>Do not use filters, masks, or another person’s document.</li>
            </ul>
          </div>
          <div className="kyc-upload-list">
            <UploadRow label="Government ID — front" type="ID_FRONT" capture="environment" uploaded={evidence.ID_FRONT} busy={busyType === "ID_FRONT"} onChange={uploadEvidence} />
            <UploadRow label="Government ID — back (if applicable)" type="ID_BACK" capture="environment" uploaded={evidence.ID_BACK} busy={busyType === "ID_BACK"} onChange={uploadEvidence} />
            {evidence.SELFIE ? (
              <div className="kyc-liveness-complete">
                <span className="kyc-upload-icon" aria-hidden="true">OK</span>
                <span><strong>Liveness selfie</strong><small>Completed securely</small></span>
              </div>
            ) : (
              <div className="kyc-liveness-panel">
                {livenessLive ? (
                  <>
                    <video ref={videoRef} muted playsInline className="kyc-liveness-video" />
                    <p>Look straight, then slowly turn left and right, and blink twice.</p>
                    <button className="button button-primary" type="button" disabled={busyType === "SELFIE"} onClick={() => void captureLiveness()}>
                      {busyType === "SELFIE" ? "Verifying…" : "Capture liveness selfie"}
                    </button>
                    <button className="button button-secondary" type="button" onClick={stopLiveness}>Cancel</button>
                  </>
                ) : (
                  <>
                    <strong>Liveness selfie check</strong>
                    <p>Use the front camera and complete the on-screen movement prompt.</p>
                    <button className="button button-primary" type="button" disabled={busyType === "SELFIE"} onClick={() => void startLiveness()}>
                      Start liveness check
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          <button className="button button-primary panel-button" type="button" disabled={!evidence.ID_FRONT || !evidence.SELFIE || busyType !== null} onClick={() => void submitApplication()}>
            {busyType === "submit" ? "Submitting…" : "Submit for review"}
          </button>
        </>
      )}
      {error && <p className="auth-error kyc-error" role="alert">{error} {error.includes("Authentication") && <Link href="/auth">Sign in</Link>}</p>}
    </section>
  );
}

function UploadRow({
  label,
  type,
  capture,
  uploaded,
  busy,
  onChange
}: {
  label: string;
  type: EvidenceType;
  capture: "environment" | "user";
  uploaded: boolean;
  busy: boolean;
  onChange: (type: EvidenceType, event: ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <label className="kyc-upload-row">
      <span className="kyc-upload-icon" aria-hidden="true">{uploaded ? "OK" : "+"}</span>
      <span className="kyc-upload-label"><strong>{label}</strong><small>{uploaded ? "Uploaded securely" : "JPEG, PNG, or WebP"}</small></span>
      <span className="button button-small button-secondary">{busy ? "Uploading…" : uploaded ? "Uploaded" : "Choose"}</span>
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture={capture}
        disabled={busy}
        aria-label={label}
        onChange={(event) => onChange(type, event)}
      />
    </label>
  );
}
