import type { Metadata } from "next";
import Link from "next/link";

import { canSeeAllProjects, getViewer } from "@/lib/access";
import { loadAppData, type AppUser } from "@/lib/airtable/load-app-data";
import ViewAsSelect from "./view-as-select";
import "./globals.css";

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
    <html lang="en">
      <body>
        <header>
          <div className="header-row">
            <div>
              <h1>NMU Onboarding</h1>
              <p>Development copy only.</p>
            </div>
            <nav>
              <Link href="/my-work">My work</Link>
              {viewer && canSeeAllProjects(viewer) && <Link href="/projects">All projects</Link>}
              {viewer?.userType === "Admin" && <Link href="/projects/new">Create project</Link>}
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
