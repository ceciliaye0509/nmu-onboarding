import type { Metadata } from "next";
import localFont from "next/font/local";
import Image from "next/image";
import Link from "next/link";

import { canOpenProjectsPage, getSignedInEmail, getViewer } from "@/lib/access";
import { loadAppData, type AppUser } from "@/lib/airtable/load-app-data";
import AdminMenu from "./admin-menu";
import { SignOutButton } from "./login/sign-in-button";
import "./globals.css";

// The same fonts as nomoreunder.org: Montserrat for headings, Lato for text.
// The font files live in app/fonts (latin subset from Fontsource, SIL Open Font License,
// see the -OFL.txt files there), so the build does not download them from Google Fonts.
// Dec 2 (Cecilia Ye): the production build of PR #42 failed twice inside next/font/google
// ("Cannot read properties of null"), although the same code had built as a preview.
const montserrat = localFont({
  src: [
    { path: "./fonts/montserrat-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./fonts/montserrat-latin-700-normal.woff2", weight: "700", style: "normal" },
    { path: "./fonts/montserrat-latin-800-normal.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-montserrat",
  display: "swap",
});
const lato = localFont({
  src: [
    { path: "./fonts/lato-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/lato-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-lato",
  display: "swap",
});

// Each page sets its own title, shown as "My work – NMU Onboarding" in the browser tab.
export const metadata: Metadata = {
  title: { default: "NMU Onboarding", template: "%s – NMU Onboarding" },
  description: "Onboarding management for No More Under",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Nobody is signed in on the login page, so nothing is read from Airtable there.
  let signedInEmail = "";
  let viewer: AppUser | null = null;
  try {
    signedInEmail = await getSignedInEmail();
    if (signedInEmail) viewer = await getViewer((await loadAppData()).users);
  } catch {
    // If Airtable can't be reached, the page itself shows the error.
  }

  return (
    <html lang="en" className={`${montserrat.variable} ${lato.variable}`}>
      <body>
        <header>
          <div className="header-row">
            <Link href="/my-work" className="brand">
              {/* NMU's logo from nomoreunder.org (added Nov 4; confirm use with NMU). */}
              <Image
                src="/nmu-logo.png"
                alt="No More Under"
                width={371}
                height={153}
                className="brand-logo"
                priority
              />
              <span className="brand-name">
                Onboarding
                <span className="brand-note">Development copy</span>
              </span>
            </Link>
            {/* The menu shows only to people with access; the login page has none. */}
            <nav>
              {viewer && <>
                <Link href="/my-work">My work</Link>
                {canOpenProjectsPage(viewer) && <Link href="/projects">Projects</Link>}
                <Link href="/calendar">Calendar</Link>
                {viewer.userType === "Leadership" && <Link href="/team">My team</Link>}
                {viewer.userType === "Admin" && <AdminMenu />}
              </>}
            </nav>
            {signedInEmail && (
              <div className="signed-in">
                <span title={signedInEmail}>
                  {viewer ? <><span className="signed-in-name">{viewer.name}</span> · {viewer.userType}</> : signedInEmail}
                </span>
                <SignOutButton small />
              </div>
            )}
          </div>
        </header>
        {/* TEMPORARY test-site notice (Nov 12, Cecilia Ye): the sponsor tests this
            version with sample data. Remove before handoff, with the sample data
            (docs/sample-data.md). */}
        <p className="test-site-notice" role="note">
          Test version: every project, person and task here is sample data.
        </p>
        {children}
      </body>
    </html>
  );
}
