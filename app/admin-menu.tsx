"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// The "Admin" dropdown in the header (Nov 10, Cecilia Ye): keeps the top
// navigation on one line. Only rendered for Admins (see app/layout.tsx); the
// pages themselves still check permissions on the server.
const LINKS = [
  { href: "/users", label: "Users" },
  { href: "/templates", label: "Templates" },
  { href: "/team", label: "Staff teams" },
  { href: "/calendar", label: "Google Calendar" },
  { href: "/data-check", label: "Data check" },
];

export default function AdminMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const menu = useRef<HTMLDivElement>(null);

  // Close after moving to another page, on a click outside, or with Escape.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => { if (!menu.current?.contains(event.target as Node)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onClick); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const active = LINKS.some(link => pathname.startsWith(link.href));
  return <div className="nav-menu" ref={menu}>
    <button type="button" className={active ? "nav-menu-button active" : "nav-menu-button"} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(value => !value)}>
      Admin <span aria-hidden="true">▾</span>
    </button>
    {open && <div className="nav-menu-list">
      {LINKS.map(link => <Link key={link.href} href={link.href}>{link.label}</Link>)}
    </div>}
  </div>;
}
