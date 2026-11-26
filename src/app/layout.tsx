import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OPERANT AI — Autonomous Agent Command Center",
  description: "Give complex objectives to autonomous AI agents that plan, execute and deliver.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}