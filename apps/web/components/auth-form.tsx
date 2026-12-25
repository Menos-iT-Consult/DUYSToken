"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CountryPicker } from "./country-picker";
import { SiteIcon } from "./page-ui";
import { dispatchToast } from "./toast";

type AuthMode = "login" | "signup";

export function AuthForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [accountCreated, setAccountCreated] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [nextPath, setNextPath] = useState("/dashboard");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedPath = params.get("next");
    if (requestedPath?.startsWith("/") && !requestedPath.startsWith("//")) {
      setNextPath(requestedPath);
    }
    setReferralCode((params.get("ref") ?? "").trim().toUpperCase());
    const googleError = params.get("google_error");
    if (googleError) {
      setError(googleError === "cancelled"
        ? "Google sign-in was cancelled."
        : "Google sign-in could not be completed. Check your account and try again.");
    }
    if (params.get("google_setup") === "1") {
      setMode("signup");
      setAccountCreated(true);
      setNeedsOnboarding(true);
      void fetch("/api/auth/me", { cache: "no-store" })
        .then(async (response) => {
          const body = await response.json();
          if (!response.ok) throw new Error(body?.error?.message ?? "Could not load your account.");
          setDisplayName(body.user.displayName ?? "");
          setUsername(body.user.username ?? "");
          setUsername(body.user.username ?? "");
          setEmail(body.user.email);
        })
        .catch((loadError) => {
          setError(loadError instanceof Error ? loadError.message : "Could not load your account.");
        });
    }
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (mode === "signup" && !countryCode) {
      setError("Choose a country from the search suggestions.");
      return;
    }
    if (mode === "signup" && !/^[A-Za-z0-9][A-Za-z0-9_-]{2,39}$/.test(username)) {
      setError("Username must be 3-40 characters and use only letters, numbers, underscores or hyphens.");
      return;
    }
    setBusy(true);

    try {
      if (mode === "signup") {
        if (!accountCreated) {
          const response = await fetch("/api/auth/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, username, password })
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
            username,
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
        if (!body.user.countryCode) {
          setMode("signup");
          setAccountCreated(true);
          setNeedsOnboarding(true);
          setDisplayName(body.user.displayName ?? "");
          setUsername(body.user.username ?? "");
          setEmail(body.user.email);
          return;
        }
      }
      const requestedPath = new URLSearchParams(window.location.search).get("next");
      const nextPath = requestedPath?.startsWith("/") && !requestedPath.startsWith("//")
        ? requestedPath
        : "/dashboard";
      dispatchToast("success", mode === "login" ? "Signed in successfully." : "Account setup completed.");
      router.push(nextPath);
      router.refresh();
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Something went wrong. Please try again.";
      setError(message);
      dispatchToast("error", message);
    } finally {
      setBusy(false);
    }
  }

  function changeMode(nextMode: AuthMode) {
    if (needsOnboarding) return;
    setMode(nextMode);
    setError("");
    setAccountCreated(false);
  }

  return (
    <section className="auth-card" aria-labelledby="auth-title">
      <div className="auth-switch" role="tablist" aria-label="Account access">
        <button type="button" role="tab" aria-selected={mode === "login"} aria-disabled={needsOnboarding} disabled={needsOnboarding} className={mode === "login" ? "active" : ""} onClick={() => changeMode("login")}>Sign in</button>
        <button type="button" role="tab" aria-selected={mode === "signup"} aria-disabled={needsOnboarding} disabled={needsOnboarding} className={mode === "signup" ? "active" : ""} onClick={() => changeMode("signup")}>Create account</button>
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
              Username
              <input
                autoComplete="username"
                required
                maxLength={40}
                minLength={3}
                pattern="[A-Za-z0-9][A-Za-z0-9_-]{2,39}"
                value={username}
                onChange={(event) => setUsername(event.target.value.replace(/\s/g, ""))}
              />
            </label>
            <label>
              Country
              <CountryPicker required value={countryCode} onChange={setCountryCode} />
            </label>
            <label>
              Referral code <span className="optional-label">Optional</span>
              <input autoComplete="off" maxLength={80} value={referralCode} onChange={(event) => setReferralCode(event.target.value)} />
            </label>
          </>
        )}
        {!needsOnboarding && (
          <>
            <label>
              Email address
              <input type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            <label>
              Password
              <span className="password-input">
                <input type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={8} maxLength={256} value={password} onChange={(event) => setPassword(event.target.value)} />
                <button
                  className="password-toggle"
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                    {showPassword
                      ? <><path d="M3 3l18 18" /><path d="M10.6 10.6a2 2 0 002.8 2.8" /><path d="M9.9 5.2A10.7 10.7 0 0112 5c5.2 0 8.5 5.1 9 6-.2.5-1.3 2.1-3.1 3.5M6.2 6.2C4.2 7.5 2.8 9.5 3 11c.5.9 3.8 6 9 6 1 0 1.9-.2 2.7-.5" /></>
                      : <><path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6z" /><circle cx="12" cy="12" r="2.5" /></>}
                  </svg>
                </button>
              </span>
              <span className="field-hint">Use at least 8 characters.</span>
            </label>
          </>
        )}
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="button button-primary auth-submit" type="submit" disabled={busy}>
          {busy ? "Please wait…" : mode === "login" ? "Sign in" : accountCreated ? "Finish setup" : "Create account"}
        </button>
      </form>

      {googleEnabled && !needsOnboarding && (
        <div className="google-signin">
          <span className="auth-divider">or</span>
          <a className="button button-secondary" href={`/api/auth/google/start?next=${encodeURIComponent(nextPath)}${referralCode ? `&ref=${encodeURIComponent(referralCode)}` : ""}`}>
            <span className="google-mark"><SiteIcon name="google" /></span>
            Continue with Google
          </a>
        </div>
      )}

      <p className="auth-bottom">
        {mode === "login" ? "New to DUYS?" : "Already have an account?"}{" "}
        <button type="button" onClick={() => changeMode(mode === "login" ? "signup" : "login")}>
          {mode === "login" ? "Create an account" : "Sign in"}
        </button>
      </p>
    </section>
  );
}
