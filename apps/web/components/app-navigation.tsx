"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { UserRole } from "@prisma/client";
import { MINING_RESTART_AFTER_HOURS } from "@duys/shared";
import { dispatchToast } from "./toast";

type NavigationItem = {
  href: string;
  label: string;
  icon: "dashboard" | "tasks" | "kyc" | "claim" | "referrals" | "leaderboard" | "admin" | "mine";
};

type MiningStatus = {
  active: boolean;
  availableToClaim: boolean;
  restartEligible: boolean;
};

function isMiningStatus(value: unknown): value is MiningStatus {
  return typeof value === "object" && value !== null &&
    "active" in value && typeof value.active === "boolean" &&
    "availableToClaim" in value && typeof value.availableToClaim === "boolean" &&
    "restartEligible" in value && typeof value.restartEligible === "boolean";
}

const icons: Record<NavigationItem["icon"], React.ReactNode> = {
  dashboard: <><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></>,
  tasks: <><path d="M9 11l2 2 4-4" /><circle cx="12" cy="12" r="9" /></>,
  kyc: <><path d="M12 3l7 3v5c0 4.5-2.8 8-7 10-4.2-2-7-5.5-7-10V6l7-3z" /><path d="M9.5 12l1.7 1.7 3.8-4" /></>,
  mine: <><path d="M3 7c4.5-3.5 10-3.5 14 0l4 4-3 3-4-4c-2.5-1.5-5.2-.8-7 1" /><path d="m11 11-6 9m11-8-5 6" /></>,
  claim: <><path d="M4 7h16v10H4z" /><path d="M8 7V5h8v2M8 12h8" /></>,
  referrals: <>
    <path d="M1.5 18.5v-1.2c0-2.5 1.8-4.3 4.1-4.3h1.1c1.1 0 2 .4 2.7 1.1-1 1.1-1.5 2.5-1.5 4v2.4H3.5c-1.1 0-2-.9-2-2zM22.5 18.5v-1.2c0-2.5-1.8-4.3-4.1-4.3h-1.1c-1.1 0-2 .4-2.7 1.1 1 1.1 1.5 2.5 1.5 4v2.4h4.4c1.1 0 2-.9 2-2z" fill="currentColor" stroke="none" />
    <path d="M7.5 20.5v-2.8c0-3.1 1.8-5.2 4.5-5.2s4.5 2.1 4.5 5.2v2.8c0 1-.8 1.8-1.8 1.8H9.3c-1 0-1.8-.8-1.8-1.8z" fill="currentColor" stroke="none" />
    <circle cx="6.2" cy="8.2" r="2.8" fill="currentColor" stroke="none" />
    <circle cx="17.8" cy="8.2" r="2.8" fill="currentColor" stroke="none" />
    <circle cx="12" cy="6.8" r="3.5" fill="currentColor" stroke="none" />
  </>,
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
  const router = useRouter();
  const [mineRestartEligible, setMineRestartEligible] = useState(false);
  const [mineBusy, setMineBusy] = useState(false);
  const mineBusyRef = useRef(false);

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
        .then(async (response) => {
          if (!response.ok) throw new Error("Could not refresh mining eligibility.");
          return response.json();
        })
        .then((body) => {
          if (!isMiningStatus(body)) throw new Error("The server returned an invalid mining status.");
          if (active) setMineRestartEligible(body.restartEligible);
        })
        .catch(() => {
          if (active) console.warn("Could not refresh mining eligibility.");
        });
    };
    refresh();
    const timer = window.setInterval(refresh, 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [signedIn, adminMode]);

  async function activateMining() {
    if (mineBusyRef.current) return;
    mineBusyRef.current = true;
    setMineBusy(true);
    try {
      let successMessage = "";
      const statusResponse = await fetch("/api/mining/session", { cache: "no-store" });
      const status = await statusResponse.json().catch(() => null);
      if (!statusResponse.ok || !isMiningStatus(status)) {
        throw new Error(status?.error?.message ?? "Could not check mining status.");
      }
      setMineRestartEligible(status.restartEligible === true);

      if (status.active === true && status.restartEligible !== true) {
        dispatchToast("info", `You can restart mining after ${MINING_RESTART_AFTER_HOURS} hours.`);
        return;
      }

      if (status.restartEligible === true || status.availableToClaim === true) {
        const response = await fetch("/api/mining/claim", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            idempotencyKey: crypto.randomUUID(),
            restart: status.restartEligible === true
          })
        });
        const result = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(result?.error?.message ?? "Could not claim the mining reward.");
        }
        if (typeof result?.amount !== "string") {
          throw new Error("The mining response did not include the claimed reward.");
        }
        successMessage = status.restartEligible === true
          ? `${result.amount} DUYS added. Your next mining session has started.`
          : `${result.amount} DUYS added to your balance.`;
      } else {
        const response = await fetch("/api/mining/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idempotencyKey: crypto.randomUUID() })
        });
        const result = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(result?.error?.message ?? "Could not start mining.");
        }
        successMessage = "Mining session started.";
      }

      const updatedResponse = await fetch("/api/mining/session", { cache: "no-store" });
      const updatedStatus = await updatedResponse.json().catch(() => null);
      if (!updatedResponse.ok || !isMiningStatus(updatedStatus)) {
        throw new Error(updatedStatus?.error?.message ?? "Mining started, but the updated status could not be loaded.");
      }
      setMineRestartEligible(updatedStatus.restartEligible === true);
      window.dispatchEvent(new Event("duys:mining-updated"));
      dispatchToast("success", successMessage);
    } catch (error) {
      dispatchToast("error", error instanceof Error ? error.message : "Could not update mining.");
    } finally {
      mineBusyRef.current = false;
      setMineBusy(false);
    }
  }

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
        { href: "/tasks", label: "Tasks", icon: "tasks" },
        { href: "/dashboard", label: "Mine", icon: "mine" },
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
              onClick={(event) => {
                if (item.label === "Mine") {
                  event.preventDefault();
                  setOpen(false);
                  router.push(item.href);
                } else {
                  setOpen(false);
                }
              }}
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
              className={[
                item.label !== "Mine" && (pathname === item.href || pathname.startsWith(`${item.href}/`))
                  ? "active"
                  : "",
                item.label === "Mine" && mineRestartEligible ? "mine-restart-ready" : ""
              ].filter(Boolean).join(" ")}
              aria-current={item.label !== "Mine" && pathname === item.href ? "page" : undefined}
              aria-disabled={item.label === "Mine" && mineBusy}
              onClick={(event) => {
                if (item.label !== "Mine") return;
                event.preventDefault();
                void activateMining();
              }}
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
