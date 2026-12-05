import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";

import { isPublicPath } from "@/lib/sign-in";

// Every page and form submission needs a signed-in session, except the login
// page and the sign-in endpoints. This only checks that someone is signed in.
// Whether they are on the Airtable user list, and what they may do, is checked
// again on the server for every page and action (lib/access.ts,
// lib/airtable/authorization.ts).
export async function middleware(request: NextRequest) {
  if (isPublicPath(request.nextUrl.pathname)) return NextResponse.next();
  const secret = process.env.NEXTAUTH_SECRET;
  const token = secret ? await getToken({ req: request, secret }) : null;
  if (token?.email) return NextResponse.next();
  const login = new URL("/login", request.url);
  login.searchParams.set("callbackUrl", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(login);
}

export const config = {
  // Skip Next.js files, the browser-tab icon, robots.txt and the logo (the login page shows it).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|nmu-logo.png).*)"],
};
