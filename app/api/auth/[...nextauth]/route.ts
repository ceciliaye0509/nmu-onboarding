import NextAuth from "next-auth";

import { authOptions } from "@/lib/auth-options";

// Google sign-in endpoints (next-auth v4): /api/auth/signin, /api/auth/callback/google, /api/auth/signout.
const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
