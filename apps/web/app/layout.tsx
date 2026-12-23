import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteShell } from "../components/site-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "$DUYS | Community rewards",
    template: "%s | $DUYS"
  },
  description:
    "Follow your $DUYS community rewards, account verification and claim readiness. Rewards are tracked server-side."
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body><SiteShell>{children}</SiteShell></body>
    </html>
  );
}
