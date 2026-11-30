"use client";

import Link from "next/link";
import { useEffect } from "react";

// Shown when a page or a save fails unexpectedly. On the live site Next.js hides
// the technical message, so this page says what happened in plain words. The
// details go to the browser console (and the server log) for the team.
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="page-state">
      <h2>Something went wrong</h2>
      <p>This page could not be shown. If you were saving a change, it may not have been saved: reload the page to check.</p>
      <p className="page-state-actions">
        <button type="button" className="button-primary" onClick={() => reset()}>Try again</button>
        <Link href="/my-work" className="button-secondary">Back to My work</Link>
      </p>
    </main>
  );
}
