"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ISO_COUNTRIES } from "@duys/shared";

type AuthMode = "login" | "signup";

export function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [accountCreated, setAccountCreated] = useState(false);

  useEffect(() => {
    setReferralCode(new URLSearchParams(window.location.search).get("ref") ?? "");
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      if (mode === "signup") {
        if (!accountCreated) {
          const response = await fetch("/api/auth/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
          });
          const body = await response.json();
          if (!response.ok) {
            throw new Error(body?.error?.message ?? "Could not create your account. Please try again.");
          }
          setAccountCreated(true);
        }

        const onboardingResponse = await fetch("/api/onboarding", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            displayName,
            countryCode,
            ...(referralCode.trim() ? { referralCode: referralCode.trim() } : {})
          })
        });
        const onboardingBody = await onboardingResponse.json();
        if (!onboardingResponse.ok) {
          throw new Error(onboardingBody?.error?.message ?? "Account created, but onboarding could not be completed. Sign in to retry.");
        }
      } else {
        const response = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password })
        });
        const body = await response.json();
        if (!response.ok) {
          throw new Error(body?.error?.message ?? "Could not sign in. Please try again.");
        }
      }
      const requestedPath = new URLSearchParams(window.location.search).get("next");
      const nextPath = requestedPath?.startsWith("/") && !requestedPath.startsWith("//")
        ? requestedPath
        : "/dashboard";
      router.push(nextPath);
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError("");
    setAccountCreated(false);
  }

  return (
    <section className="auth-card" aria-labelledby="auth-title">
      <div className="auth-switch" role="tablist" aria-label="Account access">
        <button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "active" : ""} onClick={() => changeMode("login")}>Sign in</button>
        <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "active" : ""} onClick={() => changeMode("signup")}>Create account</button>
      </div>
      <div className="auth-card-heading">
        <span className="eyebrow">{mode === "login" ? "Welcome back" : accountCreated ? "Finish setup" : "Join the community"}</span>
        <h2 id="auth-title">{mode === "login" ? "Sign in to DUYS" : accountCreated ? "Complete your profile" : "Create your account"}</h2>
        <p>{mode === "login" ? "Pick up where you left off." : accountCreated ? "Your account is ready. Complete these details to finish onboarding." : "A few details to get your account started."}</p>
      </div>

      <form className="auth-form" onSubmit={submit}>
        {mode === "signup" && (
          <>
            <label>
              Display name
              <input autoComplete="name" required maxLength={80} minLength={2} value={displayName} onChange={(event) => setDisplayName(event.target.value)} />
            </label>
            <label>
              Country
              <select required value={countryCode} onChange={(event) => setCountryCode(event.target.value)}>
                <option value="">Select your country</option>
                {ISO_COUNTRIES.map((country) => <option key={country.code} value={country.code}>{country.name}</option>)}
              </select>
            </label>
            <label>
              Referral code <span className="optional-label">Optional</span>
              <input autoComplete="off" maxLength={80} value={referralCode} onChange={(event) => setReferralCode(event.target.value)} />
            </label>
          </>
        )}
        <label>
          Email address
          <input type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label>
          Password
          <input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "signup" ? 12 : 1} maxLength={256} value={password} onChange={(event) => setPassword(event.target.value)} />
          {mode === "signup" && <span className="field-hint">Use at least 12 characters.</span>}
        </label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="button button-primary auth-submit" type="submit" disabled={busy}>
          {busy ? "Please wait…" : mode === "login" ? "Sign in" : accountCreated ? "Finish setup" : "Create account"}
          {!busy && <span aria-hidden="true">↗</span>}
        </button>
      </form>

      <p className="auth-bottom">
        {mode === "login" ? "New to DUYS?" : "Already have an account?"}{" "}
        <button type="button" onClick={() => changeMode(mode === "login" ? "signup" : "login")}>
          {mode === "login" ? "Create an account" : "Sign in"}
        </button>
      </p>
    </section>
  );
}
