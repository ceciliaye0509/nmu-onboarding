import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Page not found" };

// Shown for an address that does not exist, and for a task or project that was
// deleted or never existed (the task and project pages call notFound()).
export default function NotFound() {
  return (
    <main className="page-state">
      <h2>Page not found</h2>
      <p>This page does not exist. If you followed a link to a task or project, it may have been deleted.</p>
      <p className="page-state-actions">
        <Link href="/my-work" className="button-primary">Back to My work</Link>
        <Link href="/projects" className="button-secondary">See all projects</Link>
      </p>
    </main>
  );
}
