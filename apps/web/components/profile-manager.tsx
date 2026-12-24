"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { dispatchToast } from "./toast";
import { PageIntro, Panel, RewardsDisclosure } from "./page-ui";

type Profile = {
  id: string;
  email: string;
  username: string | null;
  displayName: string | null;
  countryCode: string | null;
  kycStatus: string;
  profilePhotoKey: string | null;
  walletAddress: string | null;
  walletVerifiedAt: string | null;
};

async function readJson(response: Response) {
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error?.message ?? "The request could not be completed.");
  return body;
}

async function sha256(file: File) {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function ProfileManager({
  initialProfile,
  walletSubmissionEnabled
}: {
  initialProfile: Profile;
  walletSubmissionEnabled: boolean;
}) {
  const [profile, setProfile] = useState(initialProfile);
  const [photoUrl, setPhotoUrl] = useState(initialProfile.profilePhotoKey ? `/api/profile/photo/${initialProfile.id}` : "");
  const [walletAddress, setWalletAddress] = useState(initialProfile.walletAddress ?? "");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function reload() {
    try {
      const body = await readJson(await fetch("/api/auth/me", { cache: "no-store" }));
      setProfile(body.user);
      setPhotoUrl(body.user.profilePhotoKey ? `/api/profile/photo/${body.user.id}?t=${Date.now()}` : "");
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Could not refresh profile.";
      setError(message);
      dispatchToast("error", message);
    }
  }

  useEffect(() => {
    void reload();
  }, []);

  async function uploadPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      dispatchToast("error", "Choose a JPEG, PNG, or WebP profile photo.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      dispatchToast("error", "Profile photo must be 5 MB or smaller.");
      return;
    }
    setBusy("photo");
    setError("");
    try {
      const checksumSha256 = await sha256(file);
      const signed = await readJson(await fetch("/api/profile/photo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentType: file.type, sizeBytes: file.size, checksumSha256 })
      }));
      const upload = await fetch(signed.uploadUrl, {
        method: "PUT",
        headers: signed.requiredHeaders,
        body: file
      });
      if (!upload.ok) throw new Error("Profile photo upload failed.");
      await readJson(await fetch("/api/profile/photo", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: signed.key, contentType: file.type, sizeBytes: file.size })
      }));
      await reload();
      dispatchToast("success", "Profile photo updated.");
    } catch (uploadError) {
      const message = uploadError instanceof Error ? uploadError.message : "Could not upload profile photo.";
      setError(message);
      dispatchToast("error", message);
    } finally {
      setBusy("");
    }
  }

  async function submitWallet() {
    if (!walletSubmissionEnabled) {
      dispatchToast("error", "Wallet submission is locked by an administrator.");
      return;
    }
    const ethereum = (window as unknown as { ethereum?: { request: (args: { method: string; params: unknown[] }) => Promise<unknown> } }).ethereum;
    if (!ethereum) {
      dispatchToast("error", "A compatible wallet extension is required.");
      return;
    }
    setBusy("wallet");
    setError("");
    try {
      const accounts = await ethereum.request({ method: "eth_requestAccounts", params: [] }) as string[];
      const address = accounts[0];
      if (!address) throw new Error("No wallet account was selected.");
      const challenge = await readJson(await fetch("/api/wallet/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walletAddress: address })
      }));
      const signature = await ethereum.request({
        method: "personal_sign",
        params: [challenge.message, address]
      }) as string;
      await readJson(await fetch("/api/wallet/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walletAddress: address, challengeId: challenge.challengeId, signature })
      }));
      setWalletAddress(address);
      await reload();
      dispatchToast("success", "Wallet submitted and verified.");
    } catch (walletError) {
      const message = walletError instanceof Error ? walletError.message : "Could not submit wallet.";
      setError(message);
      dispatchToast("error", message);
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="page-stack">
      <PageIntro eyebrow="Your account" title={profile.username ?? profile.displayName ?? "DUYS member"} description="Manage profile, verification, and wallet settings." />
      {error && <p className="auth-error" role="alert">{error}</p>}
      <div className="profile-layout">
        <Panel title="Profile photo" description="JPEG, PNG, or WebP; maximum 5 MB.">
          <div className="profile-photo-area">
            {photoUrl ? <img className="profile-photo" src={photoUrl} alt="Profile" /> : <span className="profile-photo profile-photo-fallback">{(profile.username ?? profile.displayName ?? "D").slice(0, 1).toUpperCase()}</span>}
            <label className="button button-secondary">
              {busy === "photo" ? "Uploading…" : "Upload photo"}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void uploadPhoto(event)} disabled={busy !== ""} />
            </label>
          </div>
        </Panel>
        <Panel title="Account" description="Your server-verified identity details.">
          <div className="detail-list">
            <div className="detail-row"><span>Username</span><strong>{profile.username ?? "Not set"}</strong></div>
            <div className="detail-row"><span>Display name</span><strong>{profile.displayName ?? "Not set"}</strong></div>
            <div className="detail-row"><span>Email</span><strong>{profile.email}</strong></div>
            <div className="detail-row"><span>Country</span><strong>{profile.countryCode ?? "Not set"}</strong></div>
          </div>
        </Panel>
        <Panel title="KYC" description="Identity verification status.">
          <div className="profile-status-row">
            <div><span>Status</span><strong>{profile.kycStatus.replaceAll("_", " ")}</strong></div>
            <a className="button button-primary" href="/kyc">Open KYC</a>
          </div>
        </Panel>
        <Panel title="Wallet" description={walletSubmissionEnabled ? "The wallet submission portal is open." : "Wallet submission is locked until an administrator opens the portal."}>
          <div className="profile-status-row">
            <div><span>Connected wallet</span><strong>{profile.walletAddress ?? "Not submitted"}</strong></div>
            <button className="button button-primary" type="button" disabled={!walletSubmissionEnabled || busy !== ""} onClick={() => void submitWallet()}>
              {busy === "wallet" ? "Verifying…" : profile.walletVerifiedAt ? "Submit another wallet" : "Submit wallet"}
            </button>
          </div>
        </Panel>
      </div>
      <RewardsDisclosure />
    </div>
  );
}
