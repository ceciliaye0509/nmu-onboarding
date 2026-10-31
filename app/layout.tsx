import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NMU Onboarding",
  description: "Onboarding management for No More Under",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <header>
          <h1>NMU Onboarding</h1>
          <p>Development copy only. Stage 1: read Airtable.</p>
        </header>
        {children}
      </body>
    </html>
  );
}
