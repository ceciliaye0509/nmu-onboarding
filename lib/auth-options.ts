import "server-only";

import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";

import { listAllRecords } from "@/lib/airtable/client";
import { TABLES } from "@/lib/airtable/ids";
import { toAppUser } from "@/lib/airtable/load-app-data";
import { findSignInUser } from "@/lib/sign-in";

// Google sign-in with next-auth v4 (pinned to 4.24.15 in package.json).
// Google proves who the person is. The Airtable Users table decides whether
// they may come in, and lib/permissions.ts decides what they may do.
// The session cookie holds only the verified email; the user's record,
// user type and roles are read from Airtable again on every request.

/** A signed-in session lasts 8 hours, then the person signs in again. */
export const SESSION_HOURS = 8;

/** True if this server has the Google sign-in settings (see .env.example). */
export function hasSignInCredentials(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.NEXTAUTH_SECRET);
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      // Only the basic sign-in information: openid, email and profile.
      // No Gmail, Drive or other Google data.
      authorization: { params: { scope: "openid email profile", prompt: "select_account" } },
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt", maxAge: SESSION_HOURS * 60 * 60 },
  jwt: { maxAge: SESSION_HOURS * 60 * 60 },
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return "/login?error=failed";
      const google = profile as { email?: string; email_verified?: boolean } | undefined;
      if (!google?.email || google.email_verified !== true) return "/login?error=unverified";
      const users = (await listAllRecords(TABLES.users)).map(toAppUser);
      const result = findSignInUser(users, google.email);
      return result.ok ? true : `/login?error=${result.reason}`;
    },
    // Keep only the email in the session. Nothing about permissions is stored.
    async jwt({ token }) {
      return { email: token.email, sub: token.sub, iat: token.iat, exp: token.exp, jti: token.jti };
    },
    async session({ session, token }) {
      return { expires: session.expires, user: { email: token.email ?? null } };
    },
  },
};
