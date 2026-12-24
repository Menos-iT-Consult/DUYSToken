import Link from "next/link";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { getSessionUser } from "@/lib/auth";
import { AppNavigation } from "@/components/app-navigation";

export async function SiteShell({ children }: { children: ReactNode }) {
  const token = (await cookies()).get("duys_session")?.value;
  const user = token ? await getSessionUser(token) : null;

  return (
    <div className={user ? "app-layout app-layout-authenticated" : "app-layout"}>
      <AppNavigation role={user?.role ?? null} signedIn={Boolean(user)} />
      <div className="app-main">
        <header className="mobile-header">
          <Link className="brand" href="/" aria-label="$DUYS home">
            <span className="brand-symbol">$</span><span className="brand-name">DUYS<span className="brand-dot">.</span></span>
          </Link>
        </header>
        <main className="site-content">{children}</main>
        <footer className="site-footer">
          <Link className="footer-brand" href="/"><span className="brand-symbol">$</span> DUYS</Link>
          <p>Community rewards, tracked transparently.</p>
          <span className="footer-note">Server-side rewards · No on-device mining</span>
        </footer>
      </div>
    </div>
  );
}
