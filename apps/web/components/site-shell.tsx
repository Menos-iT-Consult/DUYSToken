import Link from "next/link";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { getSessionUser } from "@/lib/auth";

const publicNavigation = [
  { href: "/#about", label: "About" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#project-details", label: "Project details" },
  { href: "/#project-status", label: "Status" }
];

export async function SiteShell({ children }: { children: ReactNode }) {
  const token = (await cookies()).get("duys_session")?.value;
  const user = token ? await getSessionUser(token) : null;
  const signedInNavigation = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/dashboard#mining-tasks", label: "Mining tasks" },
    { href: "/kyc", label: "KYC" },
    { href: "/claim", label: "Claims" },
    { href: "/referrals", label: "Referrals" },
    { href: "/leaderboards", label: "Leaderboard" }
  ];
  const navigation = user ? signedInNavigation : publicNavigation;

  return (
    <div className="site-frame">
      <header className="site-header">
        <Link className="brand" href="/" aria-label="$DUYS home">
          <span className="brand-symbol">$</span><span className="brand-name">DUYS<span className="brand-dot">.</span></span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}
        </nav>
        <div className="header-actions">
          {user ? (
            <>
              {(user.role === "SUPER_ADMIN" || user.role === "OPS_MODERATOR") && (
                <Link className="button button-small button-secondary" href="/admin">Admin</Link>
              )}
              <form action="/api/auth/logout" method="post">
                <button className="button button-small button-dark" type="submit">Sign out</button>
              </form>
            </>
          ) : (
            <Link className="button button-small button-dark" href="/auth">Sign in <span aria-hidden="true">↗</span></Link>
          )}
        </div>
      </header>
      <main className="site-content">{children}</main>
      <footer className="site-footer">
        <Link className="footer-brand" href="/"><span className="brand-symbol">$</span> DUYS</Link>
        <p>Community rewards, tracked transparently.</p>
        <span className="footer-note">Server-side rewards · No on-device mining</span>
      </footer>
    </div>
  );
}
