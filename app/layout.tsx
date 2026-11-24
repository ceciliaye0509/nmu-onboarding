import type { Metadata } from "next";
import { Lato, Montserrat } from "next/font/google";
import Image from "next/image";
import Link from "next/link";

import { canOpenProjectsPage, getViewer } from "@/lib/access";
import { loadAppData, type AppUser } from "@/lib/airtable/load-app-data";
import { roleViewOptions, type RoleOption } from "@/lib/view-as-roles";
import AdminMenu from "./admin-menu";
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
  // If Airtable can't be reached, the page itself shows the error.
  let roleOptions: RoleOption[] = [];
  let viewer: AppUser | null = null;
  try {
    const data = await loadAppData();
    roleOptions = roleViewOptions(data.roles, data.users);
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
              {viewer && <Link href="/calendar">Calendar</Link>}
              {viewer?.userType === "Leadership" && <Link href="/team">My team</Link>}
              {viewer?.userType === "Admin" && <>
                <AdminMenu />
              </>}
            </nav>
            <ViewAsSelect
              options={roleOptions}
              currentId={viewer?.id || ""}
            />
          </div>
        </header>
        {/* TEMPORARY test-site notice (Nov 12, Cecilia Ye): the sponsor tests this
            version with sample data. Remove before handoff, with the sample data
            (docs/sample-data.md). */}
        <p className="test-site-notice" role="note">
          Test version: every project, person and task here is sample data. Use &ldquo;Viewing as&rdquo; at the top right to try each job title.
        </p>
        {children}
      </body>
    </html>
  );
}
