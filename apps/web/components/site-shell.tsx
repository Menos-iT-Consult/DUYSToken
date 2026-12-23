import Link from "next/link";
import type { ReactNode } from "react";

const navigation = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/kyc", label: "KYC" },
  { href: "/claim", label: "Claim" },
  { href: "/referrals", label: "Referrals" },
  { href: "/leaderboards", label: "Leaderboards" }
];

export function SiteShell({ children }: { children: ReactNode }) {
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
          <Link className="admin-link" href="/admin">Admin</Link>
          <Link className="button button-small button-dark" href="/dashboard">Account <span aria-hidden="true">↗</span></Link>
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
