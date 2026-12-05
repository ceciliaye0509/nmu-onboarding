"use client";

import { useState } from "react";
import { signIn, signOut } from "next-auth/react";

// Like the app's other buttons (app/_components/submit-button.tsx), these say
// they are working and cannot be pressed twice while Google opens.

export function SignInButton({ callbackUrl }: { callbackUrl: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="button-primary"
      disabled={busy}
      onClick={() => {
        setBusy(true);
        signIn("google", { callbackUrl }).catch(() => setBusy(false));
      }}
    >
      {busy ? "Opening Google…" : "Sign in with Google"}
    </button>
  );
}

export function SignOutButton({ small = false }: { small?: boolean }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={small ? "button-secondary button-small" : "button-secondary"}
      disabled={busy}
      onClick={() => {
        setBusy(true);
        signOut({ callbackUrl: "/login" }).catch(() => setBusy(false));
      }}
    >
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
