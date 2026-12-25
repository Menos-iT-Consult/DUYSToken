"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { UserRole } from "@prisma/client";

type NavigationItem = {
  href: string;
  label: string;
  icon: "dashboard" | "tasks" | "kyc" | "claim" | "referrals" | "leaderboard" | "admin";
};

const icons: Record<NavigationItem["icon"], React.ReactNode> = {
  dashboard: <><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></>,
  tasks: <><path d="M9 11l2 2 4-4" /><circle cx="12" cy="12" r="9" /></>,
  kyc: <><path d="M12 3l7 3v5c0 4.5-2.8 8-7 10-4.2-2-7-5.5-7-10V6l7-3z" /><path d="M9.5 12l1.7 1.7 3.8-4" /></>,
  claim: <><path d="M4 7h16v10H4z" /><path d="M8 7V5h8v2M8 12h8" /></>,
  referrals: <><circle cx="8" cy="8" r="3" /><circle cx="17" cy="7" r="2" /><path d="M3 20c.5-4 2.2-6 5-6s4.5 2 5 6M14 13c2.2 0 3.7 1.4 4 4" /></>,
  leaderboard: <><path d="M4 20V10h4v10M10 20V4h4v16M16 20v-7h4v7" /></>,
  admin: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 00.3 1.9l.1.1-1.8 1.8-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.6v.2h-2.6V20a1.7 1.7 0 00-1-1.6 1.7 1.7 0 00-1.9.3l-.1.1L7.6 17l.1-.1a1.7 1.7 0 00.3-1.9A1.7 1.7 0 006.4 14H6v-2.6h.4A1.7 1.7 0 008 10.4a1.7 1.7 0 00-.3-1.9L7.6 8l1.8-1.8.1.1a1.7 1.7 0 001.9.3A1.7 1.7 0 0012.4 5v-.2H15V5a1.7 1.7 0 001 1.6 1.7 1.7 0 001.9-.3l.1-.1 1.8 1.8-.1.1a1.7 1.7 0 00-.3 1.9 1.7 1.7 0 001.6 1h.2v2.6H21a1.7 1.7 0 00-1.6 1.4z" /></>
};

function Icon({ name }: { name: NavigationItem["icon"] }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icons[name]}
    </svg>
  );
}

export function AppNavigation({
  role,
  signedIn
}: {
  role: UserRole | null;
  signedIn: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [adminMode, setAdminMode] = useState(false);
  const pathname = usePathname();
  const [mineRestartEligible, setMineRestartEligible] = useState(false);

  useEffect(() => {
    const syncMode = () => setAdminMode(window.location.pathname === "/admin" || window.location.pathname.startsWith("/admin/"));
    syncMode();
    window.addEventListener("popstate", syncMode);
    return () => window.removeEventListener("popstate", syncMode);
  }, []);

  useEffect(() => {
    const closeOnDesktop = () => {
      if (window.innerWidth > 680) setOpen(false);
    };
    window.addEventListener("resize", closeOnDesktop);
    return () => window.removeEventListener("resize", closeOnDesktop);
  }, []);

  useEffect(() => {
    if (!signedIn || adminMode) return;
    let active = true;
    const refresh = () => {
      void fetch("/api/mining/session", { cache: "no-store" })
        .then((response) => response.json())
        .then((body) => {
          if (active) setMineRestartEligible(body.restartEligible === true);
        })
        .catch(() => undefined);
    };
    refresh();
    const timer = window.setInterval(refresh, 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [signedIn, adminMode]);

  const adminItems: NavigationItem[] = [
    { href: "/admin", label: "Overview", icon: "admin" },
    { href: "/admin/settings", label: "Settings", icon: "admin" },
    { href: "/admin/kyc", label: "KYC", icon: "kyc" },
    { href: "/admin/tasks", label: "Tasks", icon: "tasks" },
    { href: "/admin/claims", label: "Claims", icon: "claim" },
    { href: "/admin/audit", label: "Audit", icon: "leaderboard" }
  ];
  const items: NavigationItem[] = adminMode
    ? adminItems
    : signedIn
    ? [
        { href: "/dashboard", label: "Home", icon: "dashboard" },
        { href: "/dashboard#mining-tasks", label: "Tasks", icon: "tasks" },
        { href: "/dashboard#mine", label: "Mine", icon: "kyc" },
        { href: "/referrals", label: "Team", icon: "referrals" },
        { href: "/profile", label: "Profile", icon: "admin" }
      ]
    : [
        { href: "/#about", label: "About", icon: "dashboard" },
        { href: "/#how-it-works", label: "How it works", icon: "tasks" },
        { href: "/#project-details", label: "Project details", icon: "kyc" },
        { href: "/#project-status", label: "Status", icon: "leaderboard" }
      ];

  return (
    <>
      <button className="mobile-menu-button" type="button" aria-label="Open navigation" aria-expanded={open} onClick={() => setOpen(true)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>
      <aside className={`app-sidebar ${open ? "app-sidebar-open" : ""}`} aria-label="Primary navigation">
        <div className="sidebar-heading">
          <Link className="brand" href="/" aria-label="$DUYS home" onClick={() => setOpen(false)}>
            <span className="brand-symbol">$</span><span className="brand-name">DUYS<span className="brand-dot">.</span></span>
          </Link>
          <button className="sidebar-close" type="button" aria-label="Close navigation" onClick={() => setOpen(false)}>×</button>
        </div>
        <nav className="sidebar-nav">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={item.href !== "/" && (pathname === item.href || pathname.startsWith(item.href.split("#")[0])) ? "active" : ""}
              aria-current={pathname === item.href ? "page" : undefined}
            >
              <span className="sidebar-icon"><Icon name={item.icon} /></span>
              <span>{item.label}</span>
            </Link>
          ))}
          {!adminMode && signedIn && (role === "SUPER_ADMIN" || role === "OPS_MODERATOR") && (
            <Link href="/admin" onClick={() => setOpen(false)}>
              <span className="sidebar-icon"><Icon name="admin" /></span>
              <span>Admin</span>
            </Link>
          )}
        </nav>
        <div className="sidebar-account">
          {signedIn ? (
            <form action="/api/auth/logout" method="post">
              <button type="submit" className="sidebar-signout">Sign out</button>
            </form>
          ) : (
            <Link className="sidebar-signin" href="/auth">Sign in</Link>
          )}
        </div>
      </aside>
      {open && <button className="sidebar-backdrop" type="button" aria-label="Close navigation" onClick={() => setOpen(false)} />}
      {signedIn && !adminMode && (
        <nav className="mobile-bottom-nav" aria-label="Account navigation">
          {items.slice(0, 5).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={item.label === "Mine" && mineRestartEligible ? "mine-restart-ready" : ""}
            >
              <span><Icon name={item.icon} /></span>
              <small>{item.label}</small>
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
