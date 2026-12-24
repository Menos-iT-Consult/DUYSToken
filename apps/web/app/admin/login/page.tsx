"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { PageIntro } from "../../../components/page-ui";
import { dispatchToast } from "../../../components/toast";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [nextPath, setNextPath] = useState("/admin");

  useEffect(() => {
    const next = new URLSearchParams(window.location.search).get("next");
    if (next?.startsWith("/") && !next.startsWith("//")) setNextPath(next);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.error?.message ?? "Administrator sign-in failed.");
      dispatchToast("success", "Administrator signed in.");
      router.push(nextPath);
      router.refresh();
    } catch (loginError) {
      const message = loginError instanceof Error ? loginError.message : "Administrator sign-in failed.";
      setError(message);
      dispatchToast("error", message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-stack">
      <PageIntro eyebrow="Restricted operations" title="Administrator sign-in" description="Use this dedicated administrator endpoint. Public account sign-in cannot authenticate administrator roles." />
      <form className="auth-card admin-login-card" onSubmit={submit}>
        <label>
          Administrator email
          <input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label>
          Password
          <span className="password-input">
            <input type={showPassword ? "text" : "password"} autoComplete="current-password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} />
            <button className="password-toggle" type="button" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>
              {showPassword ? "Hide" : "Show"}
            </button>
          </span>
        </label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="button button-primary auth-submit" type="submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in to admin"}
        </button>
      </form>
    </div>
  );
}
