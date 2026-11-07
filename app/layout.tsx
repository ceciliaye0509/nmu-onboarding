import type { Metadata } from "next";
import { Lato, Montserrat } from "next/font/google";
import Image from "next/image";
import Link from "next/link";

import { canOpenProjectsPage, getViewer } from "@/lib/access";
import { loadAppData, type AppUser } from "@/lib/airtable/load-app-data";
import ViewAsSelect from "./view-as-select";
import "./globals.css";

// The same fonts as nomoreunder.org: Montserrat for headings, Lato for text.
// next/font downloads them at build time and serves them from our own site.
const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-montserrat",
});
const lato = Lato({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-lato",
});

export const metadata: Metadata = {
  title: "NMU Onboarding",
  description: "Onboarding management for No More Under",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // If Airtable can't be reached, the page itself shows the error.
  let activeUsers: AppUser[] = [];
  let viewer: AppUser | null = null;
  try {
    const data = await loadAppData();
    activeUsers = data.users.filter((u) => u.active);
    viewer = await getViewer(data.users);
  } catch {
    // ignore here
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
            <nav>
              <Link href="/my-work">My work</Link>
              {viewer && canOpenProjectsPage(viewer) && <Link href="/projects">Projects</Link>}
              {viewer && (viewer.userType === "Admin" || viewer.userType === "Leadership") && <Link href="/team">{viewer.userType === "Admin" ? "Staff teams" : "My team"}</Link>}
              {viewer?.userType === "Admin" && <>
                <Link href="/projects/new">Create project</Link>
                <Link href="/templates">Templates</Link>
              </>}
              <Link href="/data-check" className="nav-minor">
                Data check
              </Link>
            </nav>
            <ViewAsSelect
              users={activeUsers.map((u) => ({ id: u.id, name: u.name, userType: u.userType }))}
              currentId={viewer?.id || ""}
            />
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
