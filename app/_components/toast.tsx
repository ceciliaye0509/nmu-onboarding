"use client";
import { useEffect, useState, type ReactNode } from "react";

// Pop-up confirmation (Nov 19, Cecilia Ye, from tester feedback): "saved" and
// "deleted" messages appear bottom-right instead of at the top of the page,
// where they were easy to miss. They close by themselves after a few seconds.
// Warnings and previews that need reading stay in the page.
export default function Toast({ children, seconds = 6 }: { children: ReactNode; seconds?: number }) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setOpen(false), seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [seconds]);
  if (!open) return null;
  return <div className="toast" role="status">
    <span>{children}</span>
    <button type="button" className="toast-close" aria-label="Close message" onClick={() => setOpen(false)}>×</button>
  </div>;
}
