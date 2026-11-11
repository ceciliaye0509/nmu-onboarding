"use client";

import { signIn, signOut } from "next-auth/react";

export function SignInButton({ callbackUrl }: { callbackUrl: string }) {
  return (
    <button type="button" className="button-primary" onClick={() => signIn("google", { callbackUrl })}>
      Sign in with Google
    </button>
  );
}

export function SignOutButton() {
  return (
    <button type="button" className="button-secondary" onClick={() => signOut({ callbackUrl: "/login" })}>
      Sign out
    </button>
  );
}
