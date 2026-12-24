import type { Metadata } from "next";
import { AuthForm } from "../../components/auth-form";

export const metadata: Metadata = { title: "Sign in or create an account" };

export default function AuthPage() {
  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
    process.env.GOOGLE_CLIENT_SECRET?.trim()
  );

  return (
    <div className="auth-page">
      <section className="auth-intro">
        <span className="eyebrow">Your DUYS account</span>
        <h1>Good things grow <span>together.</span></h1>
        <p>Sign in to continue, or create an account to join the community rewards platform.</p>
        <div className="auth-note">
          <span aria-hidden="true">i</span>
          <p>Rewards are tracked and verified server-side. This platform does not perform on-device cryptocurrency mining.</p>
        </div>
      </section>
      <AuthForm googleEnabled={googleEnabled} />
    </div>
  );
}
