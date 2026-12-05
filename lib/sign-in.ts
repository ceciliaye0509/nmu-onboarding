// Who may use the app (CLAUDE.md > Decision status > Login).
// Google only tells us WHO someone is. Whether they may come in is decided here,
// from the Airtable Users table, on every request (not only at sign-in).
//
// This file only calculates. It never talks to Airtable or Google, so it can be
// tested on its own (see sign-in.test.ts).

export type SignInUser = {
  id: string;
  email: string;
  active: boolean;
  userType: string; // Users → Rights: "Admin" | "Staff" | "Leadership" | ""
};

export type SignInRefusal = "not-found" | "duplicate" | "inactive" | "no-user-type";

export type SignInResult = { ok: true; userId: string } | { ok: false; reason: SignInRefusal };

/** Emails are compared without case and surrounding spaces. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * The one Users record for this email, if it may use the app:
 * exactly one record has the email, it is Active, and Rights is a valid user type.
 * Nobody is created or given a default user type.
 */
export function findSignInUser(users: SignInUser[], email: string): SignInResult {
  const wanted = normalizeEmail(email);
  if (!wanted) return { ok: false, reason: "not-found" };
  const matches = users.filter((u) => normalizeEmail(u.email) === wanted);
  if (matches.length === 0) return { ok: false, reason: "not-found" };
  if (matches.length > 1) return { ok: false, reason: "duplicate" };
  const user = matches[0];
  if (!user.active) return { ok: false, reason: "inactive" };
  if (!["Admin", "Staff", "Leadership"].includes(user.userType)) return { ok: false, reason: "no-user-type" };
  return { ok: true, userId: user.id };
}

/** What the login page says for each refusal. */
export const REFUSAL_MESSAGES: Record<SignInRefusal | "unverified" | "not-configured" | "not-set-up" | "failed", string> = {
  "not-found": "This Google account is not on the NMU Onboarding user list. Ask an Admin to add your email to the Users table.",
  duplicate: "This email appears more than once in the Users table, so the app cannot tell which person you are. Ask an Admin to remove the duplicate.",
  inactive: "This account has been deactivated. Ask an Admin if you need access again.",
  "no-user-type": "This account has no valid user type (Admin, Staff or Leadership). Ask an Admin to set Rights in the Users table.",
  unverified: "Google has not verified this email address, so it cannot be used to sign in.",
  "not-configured": "Sign-in is not set up for this address. Use the app's main address instead.",
  "not-set-up": "Google sign-in is not set up on this server yet, so nobody can sign in. See docs/google-sign-in-setup.md.",
  failed: "Sign-in did not complete. Please try again.",
};

/**
 * Sign-in only works on the one address it was set up for (NEXTAUTH_URL):
 * localhost on a laptop, or the fixed Netlify production address. Any other
 * address, such as a Netlify deploy preview, gets no sign-in and no way around it.
 */
export function signInAvailable(configuredUrl: string | undefined, requestHost: string | null, hasCredentials: boolean): boolean {
  if (!hasCredentials || !configuredUrl || !requestHost) return false;
  try {
    return new URL(configuredUrl).host.toLowerCase() === requestHost.toLowerCase();
  } catch {
    return false;
  }
}

/** Pages anyone may open without signing in. Everything else needs a session. */
export function isPublicPath(pathname: string): boolean {
  return pathname === "/login" || pathname.startsWith("/api/auth/");
}

/**
 * Where to go after signing in: a page of this app only. Anything else, such as
 * another website ("//example.com", or "/" plus a backslash) or a full address, goes to My work.
 */
export function safeCallbackUrl(callbackUrl: string | undefined): string {
  if (!callbackUrl || !callbackUrl.startsWith("/") || callbackUrl.startsWith("//")) return "/my-work";
  // Browsers read a backslash as "/" and skip tabs and line breaks, so those could leave the app too.
  if (/[\\\u0000-\u001f]/.test(callbackUrl)) return "/my-work";
  if (callbackUrl === "/login" || callbackUrl.startsWith("/login?") || callbackUrl.startsWith("/api/auth")) return "/my-work";
  return callbackUrl;
}
