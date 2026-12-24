import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SiteShell } from "../components/site-shell";
import { ToastProvider } from "../components/toast";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "$DUYS | Community rewards",
    template: "%s | $DUYS"
  },
  description:
    "Follow your $DUYS community rewards, account verification and claim readiness. Rewards are tracked server-side."
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#7658f5"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body><ToastProvider><SiteShell>{children}</SiteShell></ToastProvider></body>
    </html>
  );
}
